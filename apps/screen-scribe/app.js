const $ = id => document.getElementById(id);
const v = $('v'), out = $('out');
let worker, stream, timer, mailTimer, wake, running = false, busy = false, sending = false;

for (const id of ['url', 'key', 'every', 'batch', 'out']) {
  const saved = localStorage.getItem('ss_' + id);
  if (saved !== null) $(id).value = saved;
  $(id).addEventListener('change', () => localStorage.setItem('ss_' + id, $(id).value));
}
let pending = localStorage.getItem('ss_pending') || '';
let seen = [];

const status = s => $('status').textContent = s;
const save = () => { localStorage.setItem('ss_out', out.value); localStorage.setItem('ss_pending', pending); };

// Keep only lines not captured recently (the screen barely changes between shots).
const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
function fresh(lines) {
  const add = [];
  for (const line of lines) {
    const k = norm(line);
    if (k.length < 3 || seen.includes(k)) continue;
    seen.push(k); add.push(line.trim());
  }
  seen = seen.slice(-400);
  return add;
}

// Grayscale, and invert dark-mode screens so text is dark on light.
function grab() {
  const s = Math.min(1, 2200 / v.videoWidth);
  const c = document.createElement('canvas');
  c.width = v.videoWidth * s; c.height = v.videoHeight * s;
  const x = c.getContext('2d');
  x.drawImage(v, 0, 0, c.width, c.height);
  const img = x.getImageData(0, 0, c.width, c.height), d = img.data;
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) {
    const g = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
    d[i] = d[i + 1] = d[i + 2] = g; sum += g;
  }
  if (sum / (d.length / 4) < 100)
    for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = 255 - d[i];
  x.putImageData(img, 0, 0);
  return c;
}

async function shot() {
  if (busy || !v.videoWidth) return;
  busy = true;
  try {
    status('Reading...');
    const { data } = await worker.recognize(grab());
    const lines = data.lines.filter(l => l.confidence > 55).map(l => l.text);
    const add = fresh(lines);
    if (add.length) {
      const block = `\n[${new Date().toLocaleTimeString()}]\n${add.join('\n')}\n`;
      out.value += block; pending += block; save();
      out.scrollTop = out.scrollHeight;
    }
    if (running) status(`Running. ${add.length} new lines`);
  } catch (e) { status('OCR error: ' + e.message); }
  busy = false;
}

async function email() {
  if (sending || !pending.trim()) return;
  if (!$('url').value) return status('No email URL set. Use Share.');
  sending = true;
  const body = pending;
  try {
    const r = await fetch($('url').value.trim(), {
      method: 'POST', body: JSON.stringify({ key: $('key').value, text: body })
    });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error);
    pending = pending.slice(body.length); save();
    status('Emailed');
  } catch (e) { status('Email failed, will retry: ' + e.message); }
  sending = false;
}

async function lock() { try { wake = await navigator.wakeLock.request('screen'); } catch {} }

async function start() {
  $('start').disabled = true;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment', width: { ideal: 3840 }, height: { ideal: 2160 } }
    });
    v.srcObject = stream; await v.play();
    status('Loading OCR (first time takes a while)...');
    worker ||= await Tesseract.createWorker('eng');
    running = true; $('start').textContent = 'Stop';
    await lock();
    timer = setInterval(shot, $('every').value * 1000);
    if (+$('batch').value) mailTimer = setInterval(email, $('batch').value * 60000);
    status('Running');
  } catch (e) { stop(); status('Failed: ' + e.message); }
  $('start').disabled = false;
}

function stop() {
  running = false;
  clearInterval(timer); clearInterval(mailTimer);
  stream?.getTracks().forEach(t => t.stop());
  wake?.release().catch(() => {});
  $('start').textContent = 'Start';
  status('Stopped');
}

$('start').onclick = () => running ? (stop(), email()) : start();
$('send').onclick = email;
$('share').onclick = async () => {
  if (!out.value.trim()) return;
  try {
    if (navigator.share) await navigator.share({ text: out.value });
    else { await navigator.clipboard.writeText(out.value); status('Copied'); }
  } catch {}
};
$('clear').onclick = () => { if (confirm('Clear all text?')) { out.value = pending = ''; seen = []; save(); } };
document.addEventListener('visibilitychange', () => { if (running && !document.hidden) { lock(); v.play(); } });
