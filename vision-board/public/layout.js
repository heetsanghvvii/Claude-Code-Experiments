// Pure functions: sizes, search terms and where each photo goes. No DOM.

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const SIZES = {
  phone: { w: 1290, h: 2796 },
  laptop: { w: 2880, h: 1800 },
  print: { w: 2480, h: 3508 },
};

const MAX_AREA = 16_000_000; // iPhone Safari refuses canvases above about 16.7M pixels
const MAX_SIDE = 8000;

export function customSize(a, b, unit) {
  a = Number(a); b = Number(b);
  if (!(a > 0 && b > 0) || !isFinite(a) || !isFinite(b)) return null;
  if (Math.max(a, b) / Math.min(a, b) > 5) return null;
  const k = unit === 'px' ? 1 : unit === 'cm' ? 300 / 2.54 : unit === 'in' ? 300 : 3000 / Math.max(a, b);
  let w = a * k, h = b * k;
  if (Math.min(w, h) < 200) return null;
  const s = Math.min(1, Math.sqrt(MAX_AREA / (w * h)), MAX_SIDE / Math.max(w, h));
  return { w: Math.floor(w * s + 1e-6), h: Math.floor(h * s + 1e-6), reduced: s < 1 };
}

const STOP = new Set(('i im my me we our a an the to of in on at for and or with by from is am are be being become get getting got go ' +
  'have having want wanna will would like need more most some this that it every day daily year years month months week weeks ' +
  'start stop make do buy own finally new better lakh lakhs crore crores rs inr k cr').split(' '));
const FALLBACK = { Career: 'career success office', Health: 'healthy lifestyle fitness', Money: 'money savings', Travel: 'travel adventure', Love: 'love family together' };

export function searchTerms(goal) {
  const words = goal.text.toLowerCase().replace(/[^\p{L}\p{M}\s]/gu, ' ').split(/\s+/).filter((w) => w && !STOP.has(w)).slice(0, 5);
  const fallback = FALLBACK[goal.cat];
  if (!words.length) return [fallback];
  if (goal.cat === 'Money' && !words.includes('money')) words.push('money');
  return [words.join(' ').slice(0, 80), fallback];
}

function slice(r, count, rand, gap, out) {
  if (count <= 0) return;
  if (count === 1) { out.push({ ...r, rot: 0 }); return; }
  const a = rand() < 0.5 ? Math.floor(count / 2) : Math.ceil(count / 2);
  const f = Math.min(0.72, Math.max(0.28, a / count + (rand() - 0.5) * 0.12));
  if (r.w > r.h) {
    const w = (r.w - gap) * f;
    slice({ x: r.x, y: r.y, w, h: r.h }, a, rand, gap, out);
    slice({ x: r.x + w + gap, y: r.y, w: r.w - gap - w, h: r.h }, count - a, rand, gap, out);
  } else {
    const h = (r.h - gap) * f;
    slice({ x: r.x, y: r.y, w: r.w, h }, a, rand, gap, out);
    slice({ x: r.x, y: r.y + h + gap, w: r.w, h: r.h - gap - h }, count - a, rand, gap, out);
  }
}

function gridLayout(n, W, H, rand, hasWord) {
  const gap = Math.min(W, H) * 0.014;
  const box = { x: gap, y: gap, w: W - 2 * gap, h: H - 2 * gap };
  const tiles = [];
  if (!hasWord) { slice(box, n, rand, gap, tiles); return { tiles, word: null }; }

  let mid = box, midCount = n;
  if (W > H * 1.15) {
    const side = Math.max(1, Math.round(n * 0.3));
    const sw = (box.w - 2 * gap) * 0.29;
    slice({ ...box, w: sw }, side, rand, gap, tiles);
    slice({ ...box, x: box.x + box.w - sw, w: sw }, side, rand, gap, tiles);
    mid = { ...box, x: box.x + sw + gap, w: box.w - 2 * sw - 2 * gap };
    midCount = n - 2 * side;
  }
  const wh = Math.min(mid.h * 0.26, mid.w * 0.42);
  const top = Math.floor(midCount / 2);
  const th = (mid.h - wh - 2 * gap) / 2;
  const word = { x: mid.x, y: mid.y + th + gap, w: mid.w, h: wh };
  slice({ ...mid, h: th }, top, rand, gap, tiles);
  slice({ ...mid, y: word.y + wh + gap, h: th }, midCount - top, rand, gap, tiles);
  return { tiles, word };
}

function overlapLayout(n, W, H, rand, hasWord) {
  const rows = Math.min(n, Math.max(1, Math.round(Math.sqrt((n * H) / W))));
  const tiles = [];
  const ch = H / rows;
  let left = n;
  for (let r = 0; r < rows; r++) {
    const cols = Math.round(left / (rows - r));
    left -= cols;
    const cw = W / cols;
    for (let c = 0; c < cols; c++) {
      let w = cw * 1.24, h = ch * 1.24;
      if (w / h > 1.5) h = Math.min(w / 1.5, ch * 1.5);
      if (h / w > 1.5) w = Math.min(h / 1.5, cw * 1.5);
      const cx = (c + 0.5) * cw + (rand() - 0.5) * cw * 0.14;
      const cy = (r + 0.5) * ch + (rand() - 0.5) * ch * 0.14;
      tiles.push({ x: cx - w / 2, y: cy - h / 2, w, h, rot: (rand() - 0.5) * 0.2 });
    }
  }
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }
  const ww = W * (W > H * 1.15 ? 0.46 : 0.84);
  const wh = Math.min(H * 0.24, ww * 0.42);
  return { tiles, word: hasWord ? { x: (W - ww) / 2, y: (H - wh) / 2, w: ww, h: wh } : null };
}

export function layout({ n, w, h, style, seed, hasWord }) {
  return (style === 'overlap' ? overlapLayout : gridLayout)(n, w, h, rng(seed), hasWord);
}

// Topmost tile under a point, taking rotation into account.
export function hit(tiles, px, py) {
  for (let i = tiles.length - 1; i >= 0; i--) {
    const t = tiles[i];
    const dx = px - (t.x + t.w / 2), dy = py - (t.y + t.h / 2);
    const c = Math.cos(-t.rot), s = Math.sin(-t.rot);
    if (Math.abs(dx * c - dy * s) <= t.w / 2 && Math.abs(dx * s + dy * c) <= t.h / 2) return i;
  }
  return -1;
}
