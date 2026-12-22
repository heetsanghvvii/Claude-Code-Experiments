import { toBlob, wrap } from './draw.js';

// A4 pages at 300 dpi: four photos a page, then a page with the word and the goals.
const W = 2480, H = 3508, M = 140, FOOT = 150;
const INK = '#14213A';
const UI = '"Hanken Grotesk", system-ui, sans-serif';
const FAT = '"Bagel Fat One", "Hanken Grotesk", system-ui, sans-serif';

export function pdf(pages) {
  const enc = new TextEncoder(), parts = [], offsets = [];
  let size = 0;
  const put = (d) => { const b = typeof d === 'string' ? enc.encode(d) : d; parts.push(b); size += b.length; };
  const obj = (n, ...body) => { offsets[n] = size; put(`${n} 0 obj\n`); body.forEach(put); put('\nendobj\n'); };
  put('%PDF-1.4\n');
  obj(1, '<</Type/Catalog/Pages 2 0 R>>');
  obj(2, `<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
  const draw = 'q 595.28 0 0 841.89 0 0 cm /I Do Q';
  pages.forEach((p, i) => {
    const n = 3 + i * 3;
    obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I ${n + 1} 0 R>>>>/Contents ${n + 2} 0 R>>`);
    obj(n + 1, `<</Type/XObject/Subtype/Image/Width ${p.w}/Height ${p.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.jpeg.length}>>stream\n`, p.jpeg, '\nendstream');
    obj(n + 2, `<</Length ${draw.length}>>stream\n${draw}\nendstream`);
  });
  const xref = size, count = offsets.length;
  put(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let i = 1; i < count; i++) put(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  put(`trailer<</Size ${count}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}

function cutLine(ctx, x, y, w, h) {
  ctx.save();
  ctx.setLineDash([22, 16]); ctx.lineWidth = 3; ctx.strokeStyle = '#7C8AA0';
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

function photoPage(ctx, imgs) {
  const gap = 60, cw = (W - 2 * M - gap) / 2, ch = (H - 2 * M - FOOT - gap) / 2, pad = 24;
  imgs.forEach((img, i) => {
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    const turn = iw > ih; // landscape photos lie sideways so they print bigger
    const k = Math.min((cw - 2 * pad) / (turn ? ih : iw), (ch - 2 * pad) / (turn ? iw : ih));
    const w = iw * k, h = ih * k;
    ctx.save();
    ctx.translate(M + (i % 2) * (cw + gap) + cw / 2, M + Math.floor(i / 2) * (ch + gap) + ch / 2);
    if (turn) ctx.rotate(Math.PI / 2);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    cutLine(ctx, -w / 2 - pad, -h / 2 - pad, w + 2 * pad, h + 2 * pad);
    ctx.restore();
  });
}

function wordsPage(ctx, word, goals) {
  const w = W - 2 * M;
  let size = 620;
  ctx.fillStyle = INK; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'center';
  do { size *= 0.95; ctx.font = `${size}px ${FAT}`; } while (ctx.measureText(word).width > w - 160);
  ctx.fillText(word, W / 2, M + 350 + size * 0.34);
  cutLine(ctx, M, M, w, 700);
  // Twelve goals is the most the app allows, so two columns of six always fit.
  const gap = 40, cw = (w - gap) / 2, top = M + 760, ch = (H - FOOT - M - top - 5 * gap) / 6;
  goals.forEach((g, i) => {
    const x = M + (i % 2) * (cw + gap), y = top + Math.floor(i / 2) * (ch + gap);
    let s = 110, lines;
    do { s *= 0.94; ctx.font = `700 ${s}px ${UI}`; lines = wrap(ctx, g, cw - 120); } while (lines.length * s * 1.2 > ch - 70);
    lines.forEach((l, j) => ctx.fillText(l, x + cw / 2, y + ch / 2 + (j - (lines.length - 1) / 2) * s * 1.2 + s * 0.34));
    cutLine(ctx, x, y, cw, ch);
  });
}

export async function cutouts({ imgs, word, goals }) {
  const total = Math.ceil(imgs.length / 4) + 1, pages = [];
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  for (let i = 0; i < total; i++) {
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    if (i < total - 1) photoPage(ctx, imgs.slice(i * 4, i * 4 + 4));
    else wordsPage(ctx, word, goals);
    ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.font = `500 44px ${UI}`;
    ctx.fillText(`Page ${i + 1} of ${total}`, W / 2, H - M);
    const blob = await toBlob(c, 'image/jpeg', 0.92);
    pages.push({ w: W, h: H, jpeg: new Uint8Array(await blob.arrayBuffer()) });
  }
  return pdf(pages);
}
