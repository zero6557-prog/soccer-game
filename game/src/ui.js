// ui.js — papan skor, jam, bar stamina, banner gol, menu, dan layar akhir.
import { VIEW_W, VIEW_H, formatClock } from './state.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Papan skor di atas tengah: nama tim, skor, dan jam pertandingan. */
export function drawScoreboard(ctx, state) {
  const w = 460;
  const h = 52;
  const x = (VIEW_W - w) / 2;
  const y = 8;
  ctx.fillStyle = 'rgba(15,12,28,0.88)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Nama + skor kiri.
  ctx.fillStyle = '#ff8c5a';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('MERAH SENJA', x + 132, y + h / 2);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(state.score[0]), x + 168, y + h / 2 + 1);
  ctx.fillText('-', x + w / 2, y + h / 2);
  ctx.fillText(String(state.score[1]), x + w - 168, y + h / 2 + 1);
  // Nama tim tamu.
  ctx.fillStyle = '#7db4ff';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('BIRU PANTAI', x + w - 132, y + h / 2);
  // Jam pertandingan di bawah papan skor.
  ctx.fillStyle = 'rgba(15,12,28,0.88)';
  roundRect(ctx, x + w / 2 - 52, y + h + 4, 104, 30, 9);
  ctx.fill();
  ctx.fillStyle = state.clock <= 15 ? '#ff5964' : '#ffe066';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(formatClock(state.clock), x + w / 2, y + h + 20);
  // Label babak.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LIGA KAMPUNG — BABAK 2 MENIT', 36, 30);
  ctx.textAlign = 'right';
  ctx.fillText('SEPAK SENJA', VIEW_W - 36, 30);
}

/** Bar stamina pemain aktif di kiri bawah + petunjuk kontrol. */
export function drawStaminaBar(ctx, state) {
  const p = state.teams[0].players[state.active];
  if (!p) return;
  const x = 36;
  const y = VIEW_H - 44;
  ctx.fillStyle = 'rgba(15,12,28,0.75)';
  roundRect(ctx, x - 8, y - 8, 240, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('STAMINA #' + p.num, x, y + 2);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(x + 92, y - 4, 128, 9);
  ctx.fillStyle = p.stamina > 30 ? '#80ed99' : '#ffb703';
  ctx.fillRect(x + 92, y - 4, 128 * (p.stamina / 100), 9);
  // Petunjuk kontrol: pil gelap di kanan bawah, sebaris dengan bar stamina.
  const hint = 'WASD gerak · Spasi tembak · X oper · Shift lari';
  ctx.font = '12px sans-serif';
  const hw = ctx.measureText(hint).width;
  ctx.fillStyle = 'rgba(15,12,28,0.75)';
  roundRect(ctx, VIEW_W - 36 - hw - 20, y - 8, hw + 20, 34, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.textAlign = 'right';
  ctx.fillText(hint, VIEW_W - 46, y + 2);
}

/** Banner "GOOOL!" besar saat gol, membesar lalu menetap. */
export function drawGoalBanner(ctx, state) {
  const t = state.phaseT;
  const pop = t < 0.25 ? 0.6 + (t / 0.25) * 0.5 : 1.1 - Math.min(0.1, (t - 0.25) * 0.05);
  ctx.save();
  ctx.translate(VIEW_W / 2, 300);
  ctx.scale(pop, pop);
  ctx.rotate(Math.sin(t * 2) * 0.02);
  ctx.font = 'bold 92px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#1d3557';
  ctx.strokeText('GOOOL!', 0, 0);
  ctx.fillStyle = '#ffe066';
  ctx.fillText('GOOOL!', 0, 0);
  ctx.restore();
  const scorer = state.goalTeam === 0 ? 'MERAH SENJA' : 'BIRU PANTAI';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Gol untuk ' + scorer + '!', VIEW_W / 2, 372);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(state.score[0] + ' — ' + state.score[1], VIEW_W / 2, 404);
}

/** Confetti warna-warni saat gol. */
export function drawConfetti(ctx, state) {
  for (const c of state.confetti) {
    ctx.fillStyle = c.color;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillRect(-c.s / 2, -c.s / 4, c.s, c.s / 2);
    ctx.restore();
  }
}

/** Layar menu pembuka. */
export function drawMenu(ctx, state) {
  ctx.fillStyle = 'rgba(12,8,24,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe066';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText('SEPAK SENJA', VIEW_W / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('— LIGA KAMPUNG —', VIEW_W / 2, 300);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillText('Merah Senja vs Biru Pantai · 5 lawan 5 · 2 menit · senja di lapangan kampung', VIEW_W / 2, 350);
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = '#ffe066';
  const blink = Math.sin(state.time * 4) > -0.2;
  if (blink) ctx.fillText('Tekan ENTER atau klik untuk mulai', VIEW_W / 2, 420);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('WASD / panah — gerak   ·   Spasi (tahan) — charge tembakan, lepas untuk menembak', VIEW_W / 2, 478);
  ctx.fillText('X atau klik — operan   ·   Shift — sprint (menguras stamina)', VIEW_W / 2, 506);
}

/** Layar akhir pertandingan: hasil + skor + cara main lagi. */
export function drawFullTime(ctx, state) {
  ctx.fillStyle = 'rgba(12,8,24,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const result = state.winner === 0 ? 'MENANG!' : state.winner === 1 ? 'KALAH' : 'SERI';
  ctx.textAlign = 'center';
  ctx.fillStyle = state.winner === 0 ? '#80ed99' : state.winner === 1 ? '#ff5964' : '#ffe066';
  ctx.font = 'bold 76px sans-serif';
  ctx.fillText(result, VIEW_W / 2, 260);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(state.score[0] + ' — ' + state.score[1], VIEW_W / 2, 330);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText('Merah Senja vs Biru Pantai · Pertandingan selesai', VIEW_W / 2, 378);
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = '#ffe066';
  const blink = Math.sin(state.time * 4) > -0.2;
  if (blink) ctx.fillText('Tekan R untuk main lagi', VIEW_W / 2, 440);
}

/** Teks kecil "KICK-OFF" saat fase kickoff. */
export function drawKickoffLabel(ctx, state) {
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('KICK-OFF', VIEW_W / 2, 200);
}
