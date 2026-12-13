// The page the phone opens. Plain HTML so there is nothing to install.
let phonePage = #"""
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>PadSeek</title>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#000000">
<meta name="color-scheme" content="dark">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black">
<link rel="apple-touch-icon" href="/icon.png">
<link rel="icon" href="/icon.png">
<style>
* { box-sizing: border-box; margin: 0; }
html { -webkit-tap-highlight-color: transparent; -webkit-text-size-adjust: 100%; }
html, body { height: 100%; overflow: hidden; overscroll-behavior: none; background: #000; color: #fff; }
body { font: 15px/1.3 -apple-system, system-ui, sans-serif; }
/* Made for one hand: everything you press is at the bottom, under the thumb. --h and --top track the space above the keyboard. */
main { position: fixed; left: 0; right: 0; top: var(--top, 0px); height: var(--h, 100dvh); display: grid; gap: 10px; grid-template-rows: auto 1fr auto;
  padding: calc(env(safe-area-inset-top) + 10px) calc(env(safe-area-inset-right) + 14px)
           calc(env(safe-area-inset-bottom) + 12px) calc(env(safe-area-inset-left) + 14px); }
button { font: inherit; color: inherit; border: 0; background: #1c1c1e; touch-action: manipulation;
  -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; transition: transform .12s ease-out, background .12s; }
button:active { transform: scale(.95); background: #3a3a3c; }
svg { width: 26px; height: 26px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; pointer-events: none; }
svg .f { fill: currentColor; }
header { display: flex; align-items: center; gap: 9px; min-height: 36px; padding: 0 6px; }
#dot { width: 9px; height: 9px; border-radius: 50%; background: #ff9f0a; flex: none; }
.on #dot { background: #30d158; }
#status { flex: 1; min-width: 0; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#hand { height: 36px; padding: 0 14px; border-radius: 18px; font-size: 13px; color: #c7c7cc; }
#bar { display: none; gap: 10px; }
#text { flex: 1; min-width: 0; height: 50px; border: 0; border-radius: 25px; padding: 0 18px;
  background: #1c1c1e; color: #fff; font: 17px -apple-system, system-ui, sans-serif; outline: none; }
#done { height: 50px; padding: 0 20px; border-radius: 25px; background: #fff; color: #000; font-weight: 600; }
#done:active { background: #c7c7cc; }
.typing #bar { display: flex; }
.typing #keys, .typing header { display: none; }
.typing main { padding-bottom: 8px; grid-template-rows: 1fr auto; }
#pad { position: relative; border-radius: 34px; background: #141416; touch-action: none; display: grid; place-items: center; min-height: 0;
  -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; transition: background .12s; }
#pad.held { background: #26262b; }
#strip { position: absolute; top: 14px; bottom: 14px; right: 14px; width: 60px; border-radius: 24px; background: #232326; color: #98989f;
  display: grid; align-content: space-between; justify-items: center; padding: 16px 0; pointer-events: none; transition: background .12s; }
.left #strip { right: auto; left: 14px; }
#strip.held { background: #38383d; color: #fff; }
#hint { color: #98989f; text-align: center; line-height: 1.75; padding: 16px 88px 16px 16px; pointer-events: none; transition: opacity .4s; }
.left #hint { padding: 16px 16px 16px 88px; }
#hint.gone { opacity: 0; }
#keys { display: grid; gap: 8px; grid-template-columns: repeat(3, 1fr); }
#keys button { height: 64px; border-radius: 22px; display: grid; place-content: center; justify-items: center; gap: 2px; font-size: 12px; padding: 0; }
#play { background: #fff; color: #000; }
#play:active { background: #c7c7cc; }
body:not(.on) section, body:not(.on) #bar { opacity: .35; pointer-events: none; }
@media (max-height: 620px) { #keys button { height: 54px; } #keys svg { width: 24px; height: 24px; } }
@media (orientation: landscape) and (max-height: 520px) {
  body:not(.typing) main { grid-template: auto 1fr / 1fr 330px; }
  body:not(.typing) header { grid-column: 2; }
  body:not(.typing) #pad { grid-column: 1; grid-row: 1 / 3; }
  body:not(.typing) section { grid-column: 2; align-content: end; }
}
</style>
</head>
<body>
<main>
  <header>
    <span id="dot"></span>
    <span id="status" role="status">Connecting…</span>
    <button id="hand"></button>
  </header>
  <div id="pad" aria-label="Touchpad">
    <p id="hint">Slide to move<br>Tap to click<br>Hold for right click<br>Tap, then slide to drag<br>Slide the side bar to scroll</p>
    <div id="strip"><svg viewBox="0 0 24 24"><path d="M6 14.5 12 8.5l6 6"/></svg><svg viewBox="0 0 24 24"><path d="M6 9.5l6 6 6-6"/></svg></div>
  </div>
  <section>
    <div id="keys">
      <button data-hold="seekback"><svg viewBox="0 0 24 24"><path class="f" d="M11 6.5v11L3.5 12zM20 6.5v11L12.5 12z"/></svg>Skip back</button>
      <button data-tap="play" id="play"><svg viewBox="0 0 24 24"><path class="f" d="M3.5 6v12l8.5-6z"/><path d="M16 6.5v11M20.5 6.5v11" stroke-width="2.8"/></svg>Play / pause</button>
      <button data-hold="seekfwd"><svg viewBox="0 0 24 24"><path class="f" d="M13 6.5v11l7.5-5.5zM4 6.5v11l7.5-5.5z"/></svg>Skip on</button>
      <button data-hold="voldown"><svg viewBox="0 0 24 24"><path class="f" d="M4 9.5v5h3.5L12 18.5v-13l-4.5 4z"/><path d="M16 12h5"/></svg>Quieter</button>
      <button data-tap="full"><svg viewBox="0 0 24 24"><path d="M4 9V6a2 2 0 0 1 2-2h3M15 4h3a2 2 0 0 1 2 2v3M20 15v3a2 2 0 0 1-2 2h-3M9 20H6a2 2 0 0 1-2-2v-3"/></svg>Fullscreen</button>
      <button data-hold="volup"><svg viewBox="0 0 24 24"><path class="f" d="M4 9.5v5h3.5L12 18.5v-13l-4.5 4z"/><path d="M16 12h5M18.5 9.5v5"/></svg>Louder</button>
      <button data-tap="back"><svg viewBox="0 0 24 24"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>Back</button>
      <button id="kb"><svg viewBox="0 0 24 24"><rect x="2" y="5.5" width="20" height="13" rx="3"/><path d="M6 9.5h.01M10 9.5h.01M14 9.5h.01M18 9.5h.01M7.5 14.5h9"/></svg>Type</button>
      <button data-tap="apps"><svg viewBox="0 0 24 24"><rect x="3" y="7.5" width="12.5" height="12.5" rx="3"/><path d="M8.5 4H17a3.5 3.5 0 0 1 3.5 3.5V16"/></svg>Apps</button>
    </div>
    <div id="bar">
      <input id="text" aria-label="Type on your Mac" placeholder="Type on your Mac" enterkeyhint="enter"
        autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false">
      <button id="done">Done</button>
    </div>
  </section>
</main>
<script>
"use strict";
const $ = id => document.getElementById(id);
const pad = $("pad"), strip = $("strip"), text = $("text"), hint = $("hint");

// ---- Key from the QR code. Kept in the link too, so a Home Screen icon still has it.
let key = location.hash.slice(1);
try {
  if (key) localStorage.setItem("key", key); else key = localStorage.getItem("key") || "";
} catch (e) {}
if (key && !location.hash) history.replaceState(null, "", "#" + key);
addEventListener("hashchange", () => location.reload());

// SHA-256 by hand: browsers only offer theirs on https pages.
function sha256(bytes) {
  const K = [], H = [], rr = (x, n) => x >>> n | x << 32 - n;
  for (let n = 2; K.length < 64; n++) {
    let prime = true;
    for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
    if (!prime) continue;
    const frac = x => (x - Math.floor(x)) * 4294967296 | 0;
    if (H.length < 8) H.push(frac(Math.sqrt(n)));
    K.push(frac(Math.cbrt(n)));
  }
  const len = bytes.length, buf = new Uint8Array((len + 72 >> 6) << 6);
  buf.set(bytes); buf[len] = 128;
  const view = new DataView(buf.buffer);
  view.setUint32(buf.length - 4, len * 8);
  for (let o = 0; o < buf.length; o += 64) {
    const w = [];
    for (let i = 0; i < 64; i++) {
      if (i < 16) w[i] = view.getInt32(o + i * 4);
      else {
        const a = w[i - 15], b = w[i - 2];
        w[i] = w[i - 16] + (rr(a, 7) ^ rr(a, 18) ^ a >>> 3) + w[i - 7] + (rr(b, 17) ^ rr(b, 19) ^ b >>> 10) | 0;
      }
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = h + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + (e & f ^ ~e & g) + K[i] + w[i] | 0;
      const t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + (a & b ^ a & c ^ b & c) | 0;
      h = g; g = f; f = e; e = d + t1 | 0; d = c; c = b; b = a; a = t1 + t2 | 0;
    }
    [a, b, c, d, e, f, g, h].forEach((v, i) => H[i] = H[i] + v | 0);
  }
  const out = new Uint8Array(32), ov = new DataView(out.buffer);
  H.forEach((v, i) => ov.setInt32(i * 4, v));
  return out;
}
function sign(key, msg) {  // HMAC-SHA256
  const enc = new TextEncoder(), k = new Uint8Array(64);
  k.set(enc.encode(key).slice(0, 64));
  const join = (pad, m) => { const r = new Uint8Array(64 + m.length); r.set(k.map(b => b ^ pad)); r.set(m, 64); return r; };
  return [...sha256(join(0x5c, sha256(join(0x36, enc.encode(msg)))))].map(b => b.toString(16).padStart(2, "0")).join("");
}

// ---- Connection
let ws = null, heard = 0, denied = false, retry = 0;
function status(msg, on) {
  if ($("status").textContent !== msg) $("status").textContent = msg;
  document.body.classList.toggle("on", !!on);
}
const ready = () => document.body.classList.contains("on");
function send(...m) { if (ws && ws.readyState === 1 && ready()) ws.send(JSON.stringify(m)); }

function connect() {
  clearTimeout(retry);
  if (!key) return status("Scan the code on your Mac");
  if (denied || document.hidden) return;
  if (ws) { ws.onclose = null; ws.close(); }
  const s = ws = new WebSocket("ws://" + location.hostname + ":8718/");
  heard = Date.now();
  s.onmessage = e => {
    if (s !== ws) return;
    heard = Date.now();
    const m = JSON.parse(e.data);
    if (m[0] === "challenge") s.send(JSON.stringify(["sign", sign(key, m[1])]));
    else if (m[0] === "denied") { denied = true; status("Scan the new code on your Mac"); }
    else if (m[0] === "ok") m[2] ? status(m[1], true) : status("On your Mac, allow PadSeek in Accessibility settings");
  };
  s.onclose = () => {
    if (s !== ws) return;
    ws = null; letGo();
    if (!denied) { status("Looking for your Mac…"); retry = setTimeout(connect, 1000); }
  };
}
setInterval(() => {
  if (denied || !key || document.hidden) return;
  if (ws && Date.now() - heard > 4000) { status("Looking for your Mac…"); letGo(); connect(); }
  else if (ws && ws.readyState === 1) ws.send('["ping"]');
}, 1000);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { letGo(); if (ws) { ws.onclose = null; ws.close(); ws = null; } status("Connecting…"); }
  else connect();
});

// ---- Touchpad
const fingers = new Map();
let moved = 0, most = 0, began = 0, lastTap = 0, dragging = false, moveX = 0, moveY = 0, scrollX = 0, scrollY = 0, frame = 0;
let speedX = 0, speedY = 0, glide = 0, lastScroll = 0;
let onStrip = false, press = 0;

function flush() {
  frame = 0;
  if (moveX || moveY) { send("move", +moveX.toFixed(2), +moveY.toFixed(2)); moveX = moveY = 0; }
  const sx = Math.trunc(scrollX), sy = Math.trunc(scrollY);
  if (sx || sy) { send("scroll", sx, sy); scrollX -= sx; scrollY -= sy; }
}
function queue() { if (!frame) frame = requestAnimationFrame(flush); }
function stopGlide() { cancelAnimationFrame(glide); glide = 0; }
function startGlide() {  // scrolling keeps rolling after you let go
  if (performance.now() - lastScroll > 60 || Math.hypot(speedX, speedY) < 0.25) return;
  let t = performance.now();
  const tick = now => {
    const dt = Math.min(now - t, 40); t = now;
    scrollX += speedX * dt; scrollY += speedY * dt; flush();
    const f = Math.pow(0.9965, dt); speedX *= f; speedY *= f;
    glide = Math.hypot(speedX, speedY) > 0.03 ? requestAnimationFrame(tick) : 0;
  };
  glide = requestAnimationFrame(tick);
}
function letGo() {
  if (dragging) { send("up"); dragging = false; }
  fingers.clear(); stopGlide(); stopHold(); clearTimeout(press);
  pad.classList.remove("held"); strip.classList.remove("held");
}

pad.addEventListener("pointerdown", e => {
  if (!ready()) return;
  try { pad.setPointerCapture(e.pointerId); } catch (x) {}
  const gliding = glide; stopGlide();
  const now = performance.now();
  if (!fingers.size) {
    moved = 0; most = 0; began = now; speedX = speedY = 0;
    const b = strip.getBoundingClientRect();                       // a little wider than it looks
    onStrip = document.body.classList.contains("left") ? e.clientX < b.right + 8 : e.clientX > b.left - 8;
    if (onStrip) { strip.classList.add("held"); lastTap = 0; }
    else if (gliding) moved = 99;                                  // touching to stop a scroll isn't a click
    else if (now - lastTap < 280) { dragging = true; send("down"); pad.classList.add("held"); }  // tap, then hold = drag
  }
  clearTimeout(press);
  if (!fingers.size && !onStrip && !dragging && moved < 5) press = setTimeout(() => {  // hold still = right click
    moved = 99; send("right"); pad.classList.add("held"); setTimeout(() => dragging || pad.classList.remove("held"), 180);
  }, 480);
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp });
  most = Math.max(most, fingers.size);
});
pad.addEventListener("pointermove", e => {
  const f = fingers.get(e.pointerId);
  if (!f) return;
  const dx = e.clientX - f.x, dy = e.clientY - f.y, dt = Math.max(e.timeStamp - f.t, 4);
  f.x = e.clientX; f.y = e.clientY; f.t = e.timeStamp;
  moved += Math.hypot(dx, dy);
  if (moved < 5) return;                                           // ignore a wobbly tap
  clearTimeout(press);
  hint.classList.add("gone");
  if (fingers.size >= 2 || onStrip) {
    // The thumb has less room than two fingers, so the bar scrolls further for the same slide.
    const n = fingers.size, k = onStrip ? 3.6 : 2.2, sx = onStrip ? 0 : dx / n * k, sy = dy / n * k;
    scrollX += sx; scrollY += sy;
    speedX = speedX * 0.8 + sx * n / dt * 0.2; speedY = speedY * 0.8 + sy * n / dt * 0.2;
    lastScroll = performance.now();
  } else if (most < 2 || dragging) {
    const g = 1.1 + Math.min(Math.hypot(dx, dy) / dt / 1.4, 1) * 3.9;  // slow = exact, fast = across the screen
    moveX += dx * g; moveY += dy * g;
  }
  queue();
});
function lift(e) {
  if (!fingers.delete(e.pointerId)) return;
  clearTimeout(press);
  if (moved >= 5 && (onStrip ? !fingers.size : most === 2 && fingers.size === 1)) startGlide();
  if (fingers.size) return;
  flush();
  if (onStrip) { strip.classList.remove("held"); return; }
  const now = performance.now(), tap = e.type === "pointerup" && moved < 5 && now - began < 280;
  if (dragging) { send("up"); dragging = false; pad.classList.remove("held"); lastTap = tap ? now : 0; }
  else if (tap && most === 1) { send("down"); send("up"); lastTap = now; }
  else if (tap && most === 2) send("right");
}
pad.addEventListener("pointerup", lift);
pad.addEventListener("pointercancel", lift);
document.addEventListener("contextmenu", e => { if (e.target !== text) e.preventDefault(); });
document.addEventListener("gesturestart", e => e.preventDefault());

// ---- Buttons
let holdA = 0, holdB = 0;
function stopHold() { clearTimeout(holdA); clearInterval(holdB); }
for (const b of document.querySelectorAll("[data-tap],[data-hold]")) {
  const cmd = b.dataset.tap || b.dataset.hold;
  b.addEventListener("pointerdown", () => {
    stopHold(); send(cmd);
    if (b.dataset.hold) holdA = setTimeout(() => { holdB = setInterval(() => send(cmd), cmd.startsWith("vol") ? 110 : 300); }, 450);
  });
  for (const ev of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(ev, stopHold);
  b.addEventListener("click", e => { if (e.detail === 0) send(cmd); });  // VoiceOver and keyboards
}

// ---- Keyboard: send only what changed, so dictation and corrections work too.
const split = s => window.Intl && Intl.Segmenter ? [...new Intl.Segmenter().segment(s)].map(x => x.segment) : Array.from(s);
let was = [];
function sync() {
  const now = split(text.value);
  let i = 0;
  while (i < now.length && i < was.length && now[i] === was[i]) i++;
  if (was.length > i || now.length > i) send("type", was.length - i, now.slice(i).join(""));
  was = now;
}
function typing(on) {
  document.body.classList.toggle("typing", on);
  text.value = ""; was = [];
  on ? text.focus() : text.blur();
}
$("kb").addEventListener("click", () => typing(true));
$("done").addEventListener("pointerdown", e => e.preventDefault());
$("done").addEventListener("click", () => typing(false));
text.addEventListener("input", sync);
text.addEventListener("keydown", e => {
  if (e.isComposing) return;
  if (e.key === "Enter") { e.preventDefault(); sync(); send("enter"); text.value = ""; was = []; }
  else if (e.key === "Backspace" && !text.value) send("type", 1, "");
});
text.addEventListener("blur", () => document.body.classList.contains("typing") && typing(false));
// iPhones lay the keyboard over the page, so shrink to what's still visible.
function fit() {
  const v = window.visualViewport, st = document.documentElement.style, on = v && document.body.classList.contains("typing");
  st.setProperty("--h", on ? v.height + "px" : "100dvh");
  st.setProperty("--top", on ? v.offsetTop + "px" : "0px");
}
if (window.visualViewport) for (const ev of ["resize", "scroll"]) visualViewport.addEventListener(ev, fit);
new MutationObserver(fit).observe(document.body, { attributes: true, attributeFilter: ["class"] });

// ---- Which hand: puts the scroll bar on the thumb's side
let left = false;
try { left = localStorage.getItem("hand") === "left"; } catch (e) {}
function hand() { document.body.classList.toggle("left", left); $("hand").textContent = left ? "Left hand" : "Right hand"; }
$("hand").addEventListener("click", () => { left = !left; hand(); try { localStorage.setItem("hand", left ? "left" : "right"); } catch (e) {} });
hand();

connect();
</script>
</body>
</html>
"""#
