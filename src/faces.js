// Every face in the game is drawn live on a canvas, so moods can change each frame.
const INK = "#0c0c18";
function eye(c, x, y, r, m, side, look, t) {
  c.save(); c.translate(x, y); c.lineWidth = r * 0.11; c.strokeStyle = INK; c.lineJoin = c.lineCap = "round";
  const blink = m === "happy" && t % 3.4 < 0.12;
  if (m === "dizzy") { c.fillStyle = "#fff"; c.beginPath(); c.ellipse(0, 0, r, r * 1.1, 0, 0, 7); c.fill(); c.stroke(); c.beginPath(); for (let a = 0; a < 17; a += 0.3) { const q = (a / 17) * r * 0.85; c.lineTo(Math.cos(a + t * 12) * q, Math.sin(a + t * 12) * q); } c.stroke(); c.restore(); return; }
  if (m === "joy" || blink) { c.lineWidth = r * 0.24; c.beginPath(); c.arc(0, r * 0.35, r * 0.8, Math.PI * 1.1, Math.PI * 1.9); c.strokeStyle = "#fff"; c.lineWidth = r * 0.42; c.stroke(); c.strokeStyle = INK; c.lineWidth = r * 0.2; c.stroke(); c.restore(); return; }
  const wide = m === "scared" ? 1.18 : 1;
  c.beginPath(); c.ellipse(0, 0, r * 0.98 * wide, r * 1.14 * wide, 0, 0, 7); c.fillStyle = "#fff"; c.fill(); c.stroke(); c.save(); c.clip();
  const px = look * r * 0.38 - side * r * 0.12, py = m === "angry" ? r * 0.12 : 0, pr = m === "scared" ? r * 0.3 : r * 0.62;
  const g = c.createLinearGradient(0, -pr, 0, pr); g.addColorStop(0, "#04351f"); g.addColorStop(0.55, m === "angry" ? "#ff8a00" : "#0fb864"); g.addColorStop(1, m === "angry" ? "#ffe45c" : "#9dffce");
  c.beginPath(); c.ellipse(px, py, pr * 0.88, pr * 1.05, 0, 0, 7); c.fillStyle = g; c.fill(); c.stroke();
  c.fillStyle = INK; c.beginPath(); c.ellipse(px, py, pr * 0.42, pr * 0.55, 0, 0, 7); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(px - pr * 0.34, py - pr * 0.42, pr * 0.3, 0, 7); c.arc(px + pr * 0.35, py + pr * 0.4, pr * 0.14, 0, 7); c.fill();
  c.fillStyle = "#0c0c1840"; c.fillRect(-r * 2, -r * 1.4, r * 4, r * 0.55); c.restore();
  if (m === "angry") { c.fillStyle = INK; c.beginPath(); c.moveTo(-side * r * 1.35, r * -0.12); c.lineTo(side * r * 1.35, -r * 1.15); c.lineTo(side * r * 1.3, -r * 1.75); c.lineTo(-side * r * 1.4, -r * 0.6); c.fill(); }
  else { c.lineWidth = r * 0.24; c.beginPath(); const up = m === "scared" ? -1.75 : -1.5; c.moveTo(-r * 0.8, r * (up + (side < 0 ? 0.25 : -0.02))); c.quadraticCurveTo(0, r * (up - 0.3), r * 0.8, r * (up + (side > 0 ? 0.25 : -0.02))); c.strokeStyle = "#fff"; c.lineWidth = r * 0.36; c.stroke(); c.strokeStyle = INK; c.lineWidth = r * 0.22; c.stroke(); }
  c.restore();
}
export function drawEyes(c, w, h, { mood = "happy", look = 0, t = 0, sign = "", glass = true }) {
  c.clearRect(0, 0, w, h);
  if (glass) { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#0a1230"); g.addColorStop(1, "#2a5a9a"); c.fillStyle = g; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 50); c.fill(); c.fillStyle = "#ffffff22"; c.beginPath(); c.moveTo(w * 0.62, 0); c.lineTo(w * 0.78, 0); c.lineTo(w * 0.5, h); c.lineTo(w * 0.34, h); c.fill(); }
  if (sign) { c.fillStyle = "#08080f"; c.fillRect(w * 0.14, h * 0.035, w * 0.72, h * 0.2); c.fillStyle = "#ff9a1f"; c.font = `900 ${h * 0.17}px Rubik, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.direction = "rtl"; c.fillText(sign, w / 2, h * 0.143, w * 0.68); }
  const r = h * (glass ? 0.215 : 0.36), y = h * (glass ? 0.68 : 0.58), jit = mood === "angry" || mood === "scared" ? Math.sin(t * 70) * h * 0.006 : 0;
  eye(c, w * 0.29, y + jit, r, mood, -1, look, t); eye(c, w * 0.71, y - jit, r, mood, 1, look, t);
  if (mood === "scared") { c.fillStyle = "#7fd8ff"; c.strokeStyle = INK; c.lineWidth = h * 0.015; c.beginPath(); c.moveTo(w * 0.93, h * 0.4); c.quadraticCurveTo(w * 0.99, h * 0.62, w * 0.93, h * 0.64); c.quadraticCurveTo(w * 0.87, h * 0.62, w * 0.93, h * 0.4); c.fill(); c.stroke(); }
}
export function drawMouth(c, w, h, mood, t) {
  c.clearRect(0, 0, w, h); c.lineWidth = h * 0.07; c.strokeStyle = INK; c.lineJoin = "round"; const open = { happy: 0.62, joy: 0.95, angry: 0.7, scared: 0.55, dizzy: 0.4 }[mood] * (1 + Math.sin(t * 18) * 0.06), cx = w / 2;
  const shape = () => { c.beginPath();
  if (mood === "scared" || mood === "dizzy") { c.moveTo(cx - w * 0.24, h * 0.75); for (let i = 0; i <= 8; i++) c.lineTo(cx - w * 0.24 + (i * w * 0.48) / 8, h * (0.35 + (i % 2) * 0.13)); c.lineTo(cx + w * 0.24, h * 0.78); for (let i = 8; i >= 0; i--) c.lineTo(cx - w * 0.24 + (i * w * 0.48) / 8, h * (0.75 + (i % 2) * 0.13)); }
  else { const ww = mood === "angry" ? 0.36 : 0.3; c.moveTo(cx - w * ww, h * 0.12); c.quadraticCurveTo(cx, h * 0.3, cx + w * ww, h * 0.12); c.quadraticCurveTo(cx + w * 0.2, h * (0.2 + open), cx, h * (0.2 + open * 0.82)); c.quadraticCurveTo(cx - w * 0.2, h * (0.2 + open), cx - w * ww, h * 0.12); }
  c.closePath(); };
  shape(); c.fillStyle = "#5a0b1c"; c.fill(); c.save(); c.clip(); c.fillStyle = "#ff5c74"; c.beginPath(); c.ellipse(cx, h * 0.95, w * 0.16, h * 0.3, 0, 0, 7); c.fill();
  c.fillStyle = "#fff"; c.fillRect(0, h * 0.1, w, h * 0.24); if (mood === "angry") { c.lineWidth = 4; for (let i = 0; i < 12; i++) c.strokeRect(w * 0.1 + i * w * 0.07, 0, w * 0.07, h * 0.34); } c.restore(); c.lineWidth = h * 0.07; shape(); c.stroke();
}
export function drawSunFace(c, w, mood, t) { // idle | laugh | scared | rage
  c.clearRect(0, 0, w, w); c.strokeStyle = INK; c.lineJoin = c.lineCap = "round"; const s = w / 512, L = mood === "laugh", F = mood === "scared", b = L ? Math.sin(t * 22) * 9 : 0; c.save(); c.scale(s, s); c.translate(0, b);
  for (const d of [-1, 1]) {
    c.save(); c.translate(256 + d * 92, 150); c.lineWidth = 11;
    if (L) { c.beginPath(); c.arc(0, 26, 52, Math.PI * 1.1, Math.PI * 1.9); c.lineWidth = 17; c.stroke(); }
    else { c.beginPath(); c.moveTo(-66, F ? -46 : d > 0 ? 18 : -44); c.quadraticCurveTo(0, F ? -90 : -34, 66, F ? -46 : d > 0 ? -44 : 18); c.quadraticCurveTo(52, 62, 0, 62); c.quadraticCurveTo(-52, 62, -66, F ? -46 : d > 0 ? 18 : -44); c.fillStyle = "#fffdf0"; c.fill(); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(-d * 14 + Math.sin(t * 1.4) * 8, 14, F ? 9 : 19, 0, 7); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(-d * 14 - 6, 8, 6, 0, 7); c.fill();
      if (!F) { c.lineWidth = 25; c.beginPath(); c.moveTo(-d * 74, 18); c.lineTo(d * 78, -58); c.stroke(); } }
    c.restore();
  }
  c.lineWidth = 6; c.beginPath(); c.moveTo(386, 222); c.lineTo(446, 196); for (const x of [398, 414, 430]) { c.moveTo(x - 5, 200 - (x - 398) * 0.3); c.lineTo(x + 5, 226 - (x - 398) * 0.3); } c.stroke(); c.lineWidth = 9; c.beginPath(); c.moveTo(238, 236); c.quadraticCurveTo(256, 252, 274, 236); c.stroke();
  const shape = () => { c.beginPath(); if (F) { c.ellipse(256, 370, 88, 78 + Math.sin(t * 40) * 5, 0, 0, 7); } else { c.moveTo(72, 262); c.quadraticCurveTo(256, 316, 440, 262); c.quadraticCurveTo(432, L ? 500 : 440, 256, L ? 492 : 432); c.quadraticCurveTo(80, L ? 500 : 440, 72, 262); } c.closePath(); }; shape(); c.fillStyle = "#5a0b1c"; c.fill(); c.save(); c.clip();
  c.fillStyle = "#e8404f"; c.beginPath(); c.ellipse(256, L ? 470 : 420, 110, 62, 0, 0, 7); c.fill(); c.fillStyle = "#fff8e0"; c.fillRect(40, 240, 440, F ? 62 : 86); c.lineWidth = 6; for (let i = 0; i < 9; i++) c.strokeRect(58 + i * 45, 230, 45, F ? 72 : 98); if (!F) { c.fillRect(40, L ? 470 : 410, 440, 60); for (let i = 0; i < 9; i++) c.strokeRect(58 + i * 45, L ? 468 : 408, 45, 80); } c.restore(); c.lineWidth = 12; shape(); c.stroke(); c.restore();
}
export function burst(c, w, h, hue, t) { // manga focus lines
  c.fillStyle = hue; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const a = i * 2.399 + Math.floor(t * 18) * 0.7, q = 0.3 + ((i * 37) % 50) / 100; c.fillStyle = i % 3 ? "#ffffffcc" : INK; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * w * q * 0.7, h / 2 + Math.sin(a) * h * q * 1.2); c.lineTo(w / 2 + Math.cos(a - 0.018) * w * 1.3, h / 2 + Math.sin(a - 0.018) * w * 1.3); c.lineTo(w / 2 + Math.cos(a + 0.018) * w * 1.3, h / 2 + Math.sin(a + 0.018) * w * 1.3); c.fill(); }
}
export function drawLogo(c, w, h, jp) { c.clearRect(0, 0, w, h); c.lineJoin = "round"; c.save(); c.translate(w * 0.5, h * 0.42); c.transform(1, 0, -0.16, 1, 0, 0); c.strokeStyle = "#fff"; c.lineWidth = w * 0.13; c.beginPath(); c.moveTo(-w * 0.2, -h * 0.3); c.lineTo(w * 0.17, h * 0.28); c.moveTo(w * 0.13, -h * 0.28); c.lineTo(-w * 0.22, h * 0.28); c.stroke(); c.lineWidth = w * 0.045; c.beginPath(); for (const y of [-0.3, -0.21, -0.12]) { c.moveTo(w * 0.16, h * y); c.lineTo(w * 0.33, h * y); } c.stroke(); c.restore(); c.fillStyle = "#fff"; c.textAlign = "center"; c.font = `900 ${h * 0.17}px Rubik`; c.fillText("אגד", w * 0.5, h * 0.88); if (jp) { c.font = `${h * 0.1}px "Dela Gothic One"`; c.fillText("エゲッド", w * 0.5, h * 0.985); } }
