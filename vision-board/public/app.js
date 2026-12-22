import { SIZES, customSize, searchTerms, hit } from './layout.js';
import { drawBoard, shareCard, toBlob } from './draw.js';
import { cutouts } from './cutouts.js';

const $ = (id) => document.getElementById(id);
const CATS = {
  Career: 'Lead my own team',
  Health: 'Run a half marathon',
  Money: 'Build a six month safety net',
  Travel: 'See the northern lights',
  Love: 'Weekly dinner with family',
};
const COLORS = { Yellow: '#F6C945', Pink: '#F2799B', Blue: '#9CCBF2', White: '#FFFFFF', Navy: '#14213A' };
const KEY = 'vision-board-1';

const state = {
  goals: Object.keys(CATS).map((cat) => ({ cat, text: '' })),
  word: '', size: 'phone', custom: { a: 16, b: 9, unit: 'ratio' },
  style: 'overlap', count: 9, color: '#F6C945', showGoals: true, seed: 7,
};
try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  if (saved && Array.isArray(saved.goals)) Object.assign(state, saved);
} catch { /* first visit or storage blocked */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage blocked */ } };

let slots = [];      // [{ goal, img, photo, own }]
let pools = new Map(); // goal object -> { photos, next }
let selected = -1;
let plan = null;
let view = 1;        // board pixels to css pixels
let searchRun = 0;

const filled = () => state.goals.filter((g) => g.text.trim());
const dims = () => (state.size === 'custom' ? customSize(state.custom.a, state.custom.b, state.custom.unit) || SIZES.phone : SIZES[state.size]);

function syncSlots() {
  const goals = filled().length ? filled() : state.goals.slice(0, 5);
  while (slots.length < state.count) slots.push({});
  slots.length = state.count;
  slots.forEach((s, i) => { s.goal = goals[i % goals.length]; });
  if (selected >= slots.length) selected = -1;
}

const drawable = () => ({
  ...state,
  word: state.word.trim() || '2027',
  slots: slots.map((s, i) => {
    // Text goes on the last tiles because those are drawn on top.
    const goals = filled().length || Math.min(5, state.goals.length);
    return { img: s.img, goalText: s.own ? '' : s.goal.text.trim(), text: i >= slots.length - goals ? s.goal.text.trim() || s.goal.cat : '' };
  }),
});

let queued = false;
function render() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; paint(); });
}

function paint() {
  syncSlots();
  const { w, h } = dims();
  const stage = $('stage').getBoundingClientRect();
  const k = Math.min((stage.width - 88) / w, (stage.height - 72) / h);
  if (k <= 0) return;
  view = k;
  const dpr = Math.min(2, devicePixelRatio || 1);
  const c = $('board');
  const cw = w * k, ch = h * k, x = (stage.width - cw) / 2 + 12, y = (stage.height - ch) / 2 + 10;
  c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr);
  Object.assign(c.style, { width: `${cw}px`, height: `${ch}px`, left: `${x}px`, top: `${y}px` });
  const ctx = c.getContext('2d');
  ctx.scale(c.width / w, c.height / h);
  plan = drawBoard(ctx, w, h, drawable(), selected);

  const [lw, lh] = state.size === 'print' ? ['21 cm', '29.7 cm']
    : state.size === 'custom' && ['cm', 'in'].includes(state.custom.unit) && customSize(state.custom.a, state.custom.b, state.custom.unit)
      ? [`${state.custom.a} ${state.custom.unit}`, `${state.custom.b} ${state.custom.unit}`] : [`${w} px`, `${h} px`];
  $('dimW').textContent = lw; $('dimH').textContent = lh;
  Object.assign($('dimW').style, { left: `${x + cw / 2}px`, top: `${y - 18}px` });
  Object.assign($('dimH').style, { left: `${x - 20}px`, top: `${y + ch / 2}px` });

  $('tileTools').hidden = selected < 0;
  $('hint').hidden = $('shuffle').hidden = selected >= 0;
  $('swap').hidden = selected < 0 || !slots[selected]?.photo;
  renderCredits();
}

function renderCredits() {
  const used = slots.filter((s) => s.photo);
  $('credits').hidden = !used.length;
  $('creditList').replaceChildren(...used.map(({ photo }) => {
    const li = document.createElement('li'), a = document.createElement('a');
    a.textContent = photo.by;
    a.href = /^https:\/\/www\.pexels\.com\//.test(photo.url) ? photo.url : 'https://www.pexels.com';
    a.target = '_blank'; a.rel = 'noopener';
    li.append(a);
    return li;
  }));
}

/* Photos */

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function search(q) {
  const res = await fetch(`/api/photos?q=${encodeURIComponent(q)}`);
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'failed');
  return (await res.json()).photos;
}

async function poolFor(goal) {
  const photos = [], ids = new Set();
  let error;
  for (const q of searchTerms(goal)) {
    if (photos.length >= 8) break;
    try {
      for (const p of await search(q)) if (!ids.has(p.id)) { ids.add(p.id); photos.push(p); }
    } catch (e) { error = e; }
  }
  if (!photos.length && error) throw error;
  return { photos, next: 0 };
}

// Next photo for this goal that is not already on the board and actually loads.
async function takePhoto(goal) {
  const pool = pools.get(goal);
  if (!pool) return null;
  for (let tries = 0; tries < pool.photos.length; tries++) {
    const photo = pool.photos[pool.next++ % pool.photos.length];
    if (slots.some((s) => s.photo?.id === photo.id)) continue;
    try { return { photo, img: await loadImage(photo.src) }; } catch { /* try the next one */ }
  }
  return null;
}

async function fillSlot(slot) {
  const goal = slot.goal;
  const got = await takePhoto(goal);
  if (!got || slot.own || slot.goal !== goal || slots.some((s) => s !== slot && s.photo?.id === got.photo.id)) return;
  slot.photo = got.photo; slot.img = got.img;
  render();
}

async function findPhotos() {
  const goals = filled();
  if (!goals.length) {
    $('status').textContent = 'Write at least one goal first.';
    $('goals').querySelector('input').focus();
    return;
  }
  const run = ++searchRun;
  $('find').disabled = true;
  $('status').textContent = 'Finding photos…';
  syncSlots();
  for (const s of slots) if (!s.own) { s.photo = s.img = null; }
  render();
  pools = new Map();
  const results = await Promise.allSettled(goals.map(async (g) => { pools.set(g, await poolFor(g)); }));
  // One lane per goal, so two tiles never race for the same photo.
  await Promise.all(goals.map(async (g) => { for (const s of [...slots]) if (s.goal === g && !s.own && run === searchRun) await fillSlot(s); }));
  if (run !== searchRun) return;
  $('find').disabled = false;
  const failed = results.filter((r) => r.status === 'rejected').map((r) => r.reason.message);
  const empty = slots.filter((s) => !s.img).length;
  $('status').textContent = failed.includes('busy') ? 'Photo search is at its hourly limit. Try again soon, or add your own photos.'
    : failed.length ? 'Photo search is not working right now. Add your own photos instead.'
    : empty ? 'No match for some goals. Reword them, or add your own photos.' : '';
  render();
}

// Big camera photos are shrunk so 20 of them fit in a phone's memory.
async function readOwn(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const k = Math.min(1, 2000 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally { URL.revokeObjectURL(url); }
}

async function addOwn(files, targets) {
  let bad = 0;
  for (const file of files) {
    const slot = targets.shift();
    if (!slot) break;
    try { const img = await readOwn(file); Object.assign(slot, { img, own: true, photo: null }); render(); } catch { bad++; targets.unshift(slot); }
  }
  $('status').textContent = bad ? 'Some files could not be opened. Use JPG or PNG photos.' : '';
}

/* Controls */

function renderGoals() {
  $('goals').replaceChildren(...state.goals.map((g) => {
    const row = document.createElement('label'), input = document.createElement('input');
    row.className = 'goal'; row.append(g.cat, input);
    input.value = g.text; input.maxLength = 60; input.placeholder = CATS[g.cat];
    input.enterKeyHint = 'search';
    input.oninput = () => { g.text = input.value; save(); render(); };
    return row;
  }));
}

for (const cat of Object.keys(CATS)) {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = cat; b.setAttribute('aria-label', `Add a ${cat} goal`);
  b.onclick = () => {
    if (state.goals.length >= 12) { $('status').textContent = '12 goals is the limit.'; return; }
    state.goals.push({ cat, text: '' }); renderGoals(); save(); render();
    $('goals').lastElementChild.querySelector('input').focus();
  };
  $('add').append(b);
}

for (const [name, value] of Object.entries(COLORS)) {
  const label = document.createElement('label'), input = document.createElement('input');
  Object.assign(input, { type: 'radio', name: 'color', value, checked: state.color === value, title: name });
  input.setAttribute('aria-label', name); input.style.setProperty('--c', value);
  input.onchange = () => { state.color = value; save(); render(); };
  label.append(input); $('colors').append(label);
}

$('goalForm').onsubmit = (e) => { e.preventDefault(); document.activeElement?.blur(); findPhotos(); };
$('word').value = state.word;
$('word').oninput = (e) => { state.word = e.target.value; save(); render(); };

function sizeNote() {
  const custom = state.size === 'custom';
  $('custom').hidden = !custom;
  const c = custom && customSize(state.custom.a, state.custom.b, state.custom.unit);
  $('sizeNote').textContent = custom && !c ? 'That size will not work. Use two numbers, neither more than 5 times the other.'
    : c?.reduced ? `Saved at ${c.w} by ${c.h} px, the largest file browsers can make. Same shape.` : '';
  $('download').disabled = $('share').disabled = custom && !c;
}
for (const name of ['size', 'style']) for (const r of document.getElementsByName(name)) {
  r.checked = r.value === state[name];
  r.onchange = () => { state[name] = r.value; save(); sizeNote(); render(); };
}
for (const [id, key] of [['cw', 'a'], ['ch', 'b'], ['cu', 'unit']]) {
  $(id).value = state.custom[key];
  $(id).oninput = (e) => { state.custom[key] = e.target.value; save(); sizeNote(); render(); };
}
$('count').value = state.count; $('countOut').textContent = state.count;
$('count').oninput = (e) => { state.count = Number(e.target.value); $('countOut').textContent = state.count; save(); render(); };
$('count').onchange = async () => {
  syncSlots();
  for (const s of [...slots]) if (!s.img && pools.has(s.goal)) await fillSlot(s);
};
$('showGoals').checked = state.showGoals;
$('showGoals').onchange = (e) => { state.showGoals = e.target.checked; save(); render(); };

/* Tiles */

$('board').onclick = (e) => {
  const i = hit(plan.tiles, e.offsetX / view, e.offsetY / view);
  selected = i === selected ? -1 : i;
  render();
};
$('shuffle').onclick = () => { state.seed = Math.floor(Math.random() * 1e9); save(); render(); };
$('next').onclick = () => { selected = (selected + 1) % slots.length; render(); };
$('prev').onclick = () => { selected = (selected - 1 + slots.length) % slots.length; render(); };
$('done').onclick = () => { selected = -1; render(); };
$('swap').onclick = async () => {
  const slot = slots[selected];
  $('swap').disabled = true;
  await fillSlot(slot);
  $('swap').disabled = false;
};
$('ownOne').onchange = async (e) => { const slot = slots[selected]; const files = [...e.target.files]; e.target.value = ''; if (slot) await addOwn(files, [slot]); };
$('ownMany').onchange = async (e) => {
  const files = [...e.target.files]; e.target.value = '';
  syncSlots();
  await addOwn(files, [...slots.filter((s) => !s.img), ...slots.filter((s) => s.img && !s.own), ...slots.filter((s) => s.own)]);
};

/* Finish */

function saveFile(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

$('download').onclick = async () => {
  $('download').disabled = true;
  try {
    const { w, h } = dims();
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    drawBoard(c.getContext('2d'), w, h, drawable());
    saveFile(await toBlob(c, 'image/jpeg', 0.93), `vision-board-2027-${w}x${h}.jpg`);
    $('finishNote').textContent = state.size === 'print' ? 'Downloaded. Print it on A4 with borderless or fit to page.' : 'Downloaded.';
  } catch { $('finishNote').textContent = 'The download did not work. Pick a smaller size and try again.'; }
  $('download').disabled = false;
};

$('cutouts').onclick = async () => {
  const imgs = slots.filter((s) => s.img).map((s) => s.img);
  if (!imgs.length) { $('finishNote').textContent = 'Add some photos to the board first.'; return; }
  $('cutouts').disabled = true;
  try {
    saveFile(await cutouts({ imgs, word: state.word.trim() || '2027', goals: filled().map((g) => g.text.trim()) }), 'vision-board-cutouts.pdf');
    $('finishNote').textContent = 'Downloaded. Print on A4, cut along the lines, stick them on a board.';
  } catch { $('finishNote').textContent = 'The cut-outs did not work. Try again with fewer photos.'; }
  $('cutouts').disabled = false;
};

$('share').onclick = async () => {
  const { w, h } = dims();
  try {
    const blob = await toBlob(shareCard(drawable(), w, h, location.host), 'image/png');
    const file = new File([blob], 'my-2027-vision-board.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], text: `My 2027 vision board. Make yours: ${location.origin}` });
      return;
    }
    saveFile(blob, file.name);
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(location.origin)}`, '_blank', 'noopener');
    $('finishNote').textContent = 'Card downloaded. Add it to your LinkedIn or Instagram post.';
  } catch (e) {
    if (e.name !== 'AbortError') $('finishNote').textContent = 'Sharing did not work. Download the board and post it instead.';
  }
};

renderGoals(); sizeNote();
new ResizeObserver(render).observe($('stage'));
Promise.allSettled([document.fonts.load('40px "Bagel Fat One"'), document.fonts.load('650 20px "Hanken Grotesk"')]).then(render);
