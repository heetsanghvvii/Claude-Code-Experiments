import { layout } from './layout.js';

const INK = '#14213A';
const TILES = ['#F6C945', '#F2799B', '#9CCBF2', '#FFFFFF', '#E9573F'];
const UI = '"Hanken Grotesk", system-ui, sans-serif';
const FAT = '"Bagel Fat One", "Hanken Grotesk", system-ui, sans-serif';

export function wrap(ctx, text, max) {
  const lines = [];
  let line = '';
  for (let word of text.split(/\s+/)) {
    while (ctx.measureText(word).width > max && word.length > 1) {
      let k = word.length - 1;
      while (k > 1 && ctx.measureText(word.slice(0, k)).width > max) k--;
      if (line) { lines.push(line); line = ''; }
      lines.push(word.slice(0, k));
      word = word.slice(k);
    }
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > max) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

// Largest size at which the text fits the box without breaking words.
function fitText(ctx, text, font, w, h, max, min) {
  const words = text.split(/\s+/);
  let size = max, lines;
  for (;;) {
    ctx.font = font(size);
    lines = wrap(ctx, text, w);
    if ((lines.length * size * 1.12 <= h && words.every((t) => ctx.measureText(t).width <= w)) || size <= min) break;
    size = Math.max(min, size * 0.93);
  }
  const room = Math.max(1, Math.floor(h / (size * 1.12)));
  if (lines.length > room) { lines = lines.slice(0, room); lines[room - 1] += '…'; }
  return { size, lines };
}

function cover(ctx, img, w, h) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const s = Math.max(w / iw, h / ih);
  const sw = w / s, sh = h / s;
  ctx.drawImage(img, (iw - sw) / 2, (ih - sh) * 0.4, sw, sh, -w / 2, -h / 2, w, h);
}

export function drawBoard(ctx, W, H, s, selected = -1) {
  const overlap = s.style === 'overlap';
  const unit = Math.min(W, H);
  const plan = layout({ n: s.slots.length, w: W, h: H, style: s.style, seed: s.seed, hasWord: !!s.word });
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  ctx.fillStyle = s.color; ctx.fillRect(0, 0, W, H);

  const palette = TILES.filter((c) => c.toLowerCase() !== s.color.toLowerCase());
  plan.tiles.forEach((t, i) => {
    const slot = s.slots[i];
    ctx.save();
    ctx.translate(t.x + t.w / 2, t.y + t.h / 2);
    ctx.rotate(t.rot);
    let w = t.w, h = t.h;
    if (overlap) {
      const k = ctx.getTransform().a ? Math.hypot(ctx.getTransform().a, ctx.getTransform().b) : 1;
      ctx.shadowColor = 'rgba(20,33,58,.38)';
      ctx.shadowBlur = unit * 0.02 * k;
      ctx.shadowOffsetY = unit * 0.006 * k;
      ctx.fillStyle = '#fff';
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.shadowColor = 'transparent';
      const b = unit * 0.013;
      w -= 2 * b; h -= 2 * b;
    }
    ctx.save();
    ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.clip();
    if (slot.img) cover(ctx, slot.img, w, h);
    else {
      ctx.fillStyle = palette[i % palette.length];
      ctx.fillRect(-w / 2, -h / 2, w, h);
      if (slot.text) {
        const a = textArea(t, W, H, plan.word, overlap);
        const { size, lines } = fitText(ctx, slot.text, (z) => `${z}px ${FAT}`, a.w, a.h, unit * 0.085, unit * 0.024);
        const x = a.x - t.x - t.w / 2;
        const y = a.y - t.y - t.h / 2 + (a.h - lines.length * size * 1.12) / 2;
        ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        lines.forEach((l, j) => ctx.fillText(l, x, y + size * (0.85 + j * 1.12)));
      }
    }
    ctx.restore();
    if (i === selected) {
      ctx.lineWidth = unit * 0.012; ctx.strokeStyle = '#fff'; ctx.strokeRect(-w / 2, -h / 2, w, h);
      ctx.lineWidth = unit * 0.006; ctx.strokeStyle = INK; ctx.strokeRect(-w / 2, -h / 2, w, h);
    }
    ctx.restore();
  });

  if (s.showGoals) drawLabels(ctx, W, H, unit, plan, s, overlap);
  if (plan.word) drawWord(ctx, plan.word, s.word, unit, overlap, s.color);
  ctx.restore();
  return plan;
}

// The part of a tile that neighbours, the board edge and the word leave visible.
function textArea(t, W, H, word, overlap) {
  const inset = Math.min(t.w, t.h) * (overlap ? 0.26 : 0.1), edge = Math.min(W, H) * 0.03;
  const x0 = Math.max(t.x + inset, edge), x1 = Math.min(t.x + t.w - inset, W - edge);
  let y0 = Math.max(t.y + inset, edge), y1 = Math.min(t.y + t.h - inset, H - edge);
  if (word && x0 < word.x + word.w && x1 > word.x && y0 < word.y + word.h && y1 > word.y) {
    if (word.y - y0 > y1 - word.y - word.h) y1 = word.y; else y0 = word.y + word.h;
  }
  return { x: x0, y: y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0) };
}

// One strip of paper per goal, on the widest of its photos that has room.
function drawLabels(ctx, W, H, unit, plan, s, overlap) {
  const seen = new Set();
  const placed = plan.word ? [plan.word] : [];
  const size = unit * 0.032, pad = size * 0.55, edge = unit * 0.02;
  const clash = (a) => placed.some((b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h);
  const order = plan.tiles.map((t, i) => i).sort((a, b) => plan.tiles[b].w - plan.tiles[a].w);
  order.forEach((i) => {
    const t = plan.tiles[i], slot = s.slots[i];
    if (!slot.img || !slot.goalText || seen.has(slot.goalText)) return;
    ctx.font = `650 ${size}px ${UI}`;
    const x0 = Math.max(t.x, 0) + edge, x1 = Math.min(t.x + t.w, W) - edge;
    const y0 = Math.max(t.y, 0) + edge, y1 = Math.min(t.y + t.h, H) - edge;
    let lines = wrap(ctx, slot.goalText, Math.max(size * 4, x1 - x0 - 2 * pad));
    if (lines.length > 5) { lines = lines.slice(0, 5); lines[4] += '…'; }
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 2 * pad;
    const h = lines.length * size * 1.22 + pad * 1.1;
    if (h > y1 - y0) return;
    const bottom = { x: x0, y: y1 - h, w, h }, top = { x: x0, y: y0, w, h };
    const tries = overlap && t.y + t.h / 2 < H / 2 ? [top, bottom] : [bottom, top];
    tries.push({ x: x0, y: (y0 + y1 - h) / 2, w, h });
    const r = tries.find((a) => !clash(a));
    if (!r) return; // the next photo of the same goal may have room
    seen.add(slot.goalText);
    placed.push(r);
    ctx.fillStyle = '#fff'; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    lines.forEach((l, j) => ctx.fillText(l, r.x + pad, r.y + pad * 0.55 + size * (0.95 + j * 1.22)));
  });
}

// The word is a die-cut sticker: thick white edge, dark letters.
function drawWord(ctx, r, word, unit, overlap, color) {
  ctx.save();
  ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
  const { size, lines } = fitText(ctx, word, (z) => `${z}px ${FAT}`, r.w * 0.88, r.h * 0.86, r.h * 0.8, unit * 0.03);
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  if (overlap) ctx.rotate(-0.05);
  const y = (j) => (j - (lines.length - 1) / 2) * size * 1.12 + size * 0.34;
  if (overlap) {
    const k = Math.hypot(ctx.getTransform().a, ctx.getTransform().b);
    ctx.shadowColor = 'rgba(20,33,58,.45)'; ctx.shadowBlur = unit * 0.02 * k; ctx.shadowOffsetY = unit * 0.006 * k;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = size * 0.6;
    lines.forEach((l, j) => ctx.strokeText(l, 0, y(j)));
    ctx.shadowColor = 'transparent';
    lines.forEach((l, j) => ctx.strokeText(l, 0, y(j)));
    ctx.fillStyle = INK;
  } else ctx.fillStyle = color.toLowerCase() === INK.toLowerCase() ? '#fff' : INK;
  lines.forEach((l, j) => ctx.fillText(l, 0, y(j)));
  ctx.restore();
}

// Not canvas.toBlob: Chrome can hold that back for several seconds waiting for
// idle time, and by then phones refuse to open the share sheet.
export async function toBlob(canvas, type, quality) {
  const url = canvas.toDataURL(type, quality);
  if (!url.startsWith(`data:${type}`)) throw new Error('canvas too large');
  return (await fetch(url)).blob();
}

export function drawMat(ctx, W, H, step) {
  ctx.fillStyle = '#1E6B5C'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = step; x < W; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
  for (let y = step; y < H; y += step) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
  ctx.stroke();
}

export function shareCard(state, W, H, site) {
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1350;
  const ctx = c.getContext('2d');
  drawMat(ctx, 1080, 1350, 54);
  const k = Math.min(940 / W, 1060 / H);
  const w = W * k, h = H * k;
  const x = (1080 - w) / 2, y = 60 + (1060 - h) / 2;
  ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#fff'; ctx.fillRect(x, y, w, h);
  ctx.shadowColor = 'transparent';
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); drawBoard(ctx, W, H, state); ctx.restore();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.font = `62px ${FAT}`; ctx.fillText('My 2027 vision board', 540, 1226);
  ctx.font = `600 32px ${UI}`; ctx.fillText(`Make yours at ${site}`, 540, 1284);
  return c;
}
