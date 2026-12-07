// pitch.js — menggambar langit senja, tribun + penonton, lapangan, dan gawang.
import { VIEW_W, VIEW_H, PITCH, PITCH_CX, PITCH_CY, GOAL_HALF, GOAL_DEPTH } from './state.js';

function drawSunsetSky(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#2b1a4d');
  sky.addColorStop(0.35, '#7b2d5e');
  sky.addColorStop(0.62, '#e2603f');
  sky.addColorStop(0.8, '#f7a54a');
  sky.addColorStop(1, '#f9c46b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Matahari senja di kiri atas, di balik tribun.
  const sun = ctx.createRadialGradient(210, 84, 6, 210, 84, 90);
  sun.addColorStop(0, 'rgba(255,236,180,0.95)');
  sun.addColorStop(0.4, 'rgba(255,190,90,0.55)');
  sun.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(100, 0, 220, 180);
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath();
  ctx.arc(210, 84, 26, 0, Math.PI * 2);
  ctx.fill();
}

function drawStands(ctx, state) {
  // Tribun atas dan bawah, di luar garis lapangan.
  ctx.fillStyle = '#241a33';
  ctx.fillRect(30, 34, VIEW_W - 60, 70);
  ctx.fillRect(30, 616, VIEW_W - 60, 70);
  ctx.fillStyle = '#3a2b52';
  ctx.fillRect(30, 34, VIEW_W - 60, 8);
  ctx.fillRect(30, 616, VIEW_W - 60, 8);
  // Baris kursi samar.
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let y = 48; y < 100; y += 12) ctx.fillRect(34, y, VIEW_W - 68, 2);
  for (let y = 630; y < 682; y += 12) ctx.fillRect(34, y, VIEW_W - 68, 2);
  // Penonton: titik-titik warna-warni; saat gol mereka melompat.
  const jumping = state.phase === 'goal';
  const t = state.time;
  for (const d of state.crowd) {
    let dy = 0;
    if (jumping) dy = -Math.abs(Math.sin(t * 9 + d.phase)) * 10;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(d.x, d.y + dy, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Papan iklan kampung di tepi tribun.
  ctx.fillStyle = '#f4f1de';
  ctx.fillRect(30, 104, VIEW_W - 60, 4);
  ctx.fillRect(30, 612, VIEW_W - 60, 4);
}

function drawPitchGrass(ctx) {
  ctx.fillStyle = '#2f9e44';
  ctx.fillRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  // Garis potong rumput vertikal.
  for (let i = 0; i < 10; i++) {
    if (i % 2 === 0) continue;
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    const x = PITCH.left + (i * (PITCH.right - PITCH.left)) / 10;
    ctx.fillRect(x, PITCH.top, (PITCH.right - PITCH.left) / 10, PITCH.bottom - PITCH.top);
  }
}

function drawPitchLines(ctx) {
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  // Batas luar.
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  // Garis tengah + lingkaran tengah.
  ctx.beginPath();
  ctx.moveTo(PITCH_CX, PITCH.top);
  ctx.lineTo(PITCH_CX, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH_CX, PITCH_CY, 82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH_CX, PITCH_CY, 4, 0, Math.PI * 2);
  ctx.fill();
  // Kotak penalti, kotak gawang, titik penalti — kedua sisi.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.left : PITCH.right;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(x0, PITCH_CY - 125, 135 * dir, 250);
    ctx.strokeRect(x0, PITCH_CY - 72, 62 * dir, 144);
    ctx.beginPath();
    ctx.arc(x0 + 95 * dir, PITCH_CY, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Busur sudut (seperempat lingkaran, di dalam lapangan).
  const corners = [
    { cx: PITCH.left, cy: PITCH.top, a0: 0, a1: Math.PI / 2 },
    { cx: PITCH.right, cy: PITCH.top, a0: Math.PI / 2, a1: Math.PI },
    { cx: PITCH.left, cy: PITCH.bottom, a0: -Math.PI / 2, a1: 0 },
    { cx: PITCH.right, cy: PITCH.bottom, a0: Math.PI, a1: (Math.PI * 3) / 2 },
  ];
  for (const c of corners) {
    ctx.beginPath();
    ctx.arc(c.cx, c.cy, 18, c.a0, c.a1);
    ctx.stroke();
  }
}

function drawGoal(ctx, side) {
  const x0 = side === 0 ? PITCH.left : PITCH.right;
  const dir = side === 0 ? -1 : 1;
  const x1 = x0 + GOAL_DEPTH * dir;
  // Jaring: kotak di luar garis gawang.
  ctx.fillStyle = 'rgba(240,240,240,0.16)';
  ctx.fillRect(Math.min(x0, x1), PITCH_CY - GOAL_HALF, GOAL_DEPTH, GOAL_HALF * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx <= GOAL_DEPTH; gx += 8) {
    ctx.beginPath();
    ctx.moveTo(x0 + gx * dir, PITCH_CY - GOAL_HALF);
    ctx.lineTo(x0 + gx * dir, PITCH_CY + GOAL_HALF);
    ctx.stroke();
  }
  for (let gy = -GOAL_HALF; gy <= GOAL_HALF; gy += 10) {
    ctx.beginPath();
    ctx.moveTo(x0, PITCH_CY + gy);
    ctx.lineTo(x1, PITCH_CY + gy);
    ctx.stroke();
  }
  // Tiang + mistar: putih tebal.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x0, PITCH_CY - GOAL_HALF);
  ctx.lineTo(x1, PITCH_CY - GOAL_HALF);
  ctx.lineTo(x1, PITCH_CY + GOAL_HALF);
  ctx.lineTo(x0, PITCH_CY + GOAL_HALF);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x0, PITCH_CY - GOAL_HALF, 5, 0, Math.PI * 2);
  ctx.arc(x0, PITCH_CY + GOAL_HALF, 5, 0, Math.PI * 2);
  ctx.fill();
}

/** Gambar seluruh latar: langit, tribun, rumput, garis, dan kedua gawang. */
export function drawPitch(ctx, state) {
  drawSunsetSky(ctx, state);
  drawStands(ctx, state);
  drawPitchGrass(ctx);
  drawPitchLines(ctx);
  drawGoal(ctx, 0);
  drawGoal(ctx, 1);
}
