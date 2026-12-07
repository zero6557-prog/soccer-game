// players.js — pemain: gerak, stamina, ganti pemain aktif, dan gambar pemain.
import { PITCH, PLAYER_R, clamp, dist } from './state.js';

/** Gerakkan pemain menuju titik target dengan kecepatan `speed`. */
export function movePlayerToward(p, tx, ty, speed, dt) {
  const d = dist(p.x, p.y, tx, ty);
  if (d < 2) {
    p.vx *= 0.8;
    p.vy *= 0.8;
    return;
  }
  const s = Math.min(speed, (d / dt) * 0.9);
  p.vx = ((tx - p.x) / d) * s;
  p.vy = ((ty - p.y) / d) * s;
  p.dirX = (tx - p.x) / d;
  p.dirY = (ty - p.y) / d;
}

/** Pemain lapangan terdekat bola dari tim `team` (kiper dikecualikan). */
export function nearestOutfieldPlayer(team, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of team.players) {
    if (p.role === 'gk') continue;
    const d = dist(p.x, p.y, x, y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

/** Pemain aktif = pemain Merah Senja terdekat bola; bila ia menguasai bola, dialah yang aktif. */
export function updateActivePlayer(state) {
  const home = state.teams[0];
  const holder = state.ball.holder;
  if (holder && holder.team === 0 && holder.role !== 'gk') {
    state.active = home.players.indexOf(holder);
    return;
  }
  const near = nearestOutfieldPlayer(home, state.ball.x, state.ball.y);
  if (near) state.active = home.players.indexOf(near);
}

/**
 * Gerakkan pemain aktif dengan input keyboard.
 * Mengembalikan true bila pemain berlari (sprint) agar stamina berkurang.
 */
export function moveActivePlayer(state, dx, dy, sprint, dt) {
  const p = state.teams[0].players[state.active];
  if (!p) return false;
  const len = Math.hypot(dx, dy);
  if (len < 0.01) {
    p.vx *= 0.7;
    p.vy *= 0.7;
    return false;
  }
  const wantSprint = sprint && p.stamina > 1;
  const speed = p.speed * (wantSprint ? 1.5 : 1);
  p.vx = (dx / len) * speed;
  p.vy = (dy / len) * speed;
  p.dirX = dx / len;
  p.dirY = dy / len;
  if (wantSprint) {
    p.stamina = Math.max(0, p.stamina - 30 * dt);
    return true;
  }
  return false;
}

/** Integrasikan posisi semua pemain; stamina pulih saat tidak sprint. */
export function updatePlayers(state, dt, sprinting) {
  for (const team of state.teams) {
    for (const p of team.players) {
      p.x = clamp(p.x + p.vx * dt, PITCH.left - 40, PITCH.right + 40);
      p.y = clamp(p.y + p.vy * dt, PITCH.top - 30, PITCH.bottom + 30);
      p.stealCd = Math.max(0, p.stealCd - dt);
      const isSprinting = sprinting && team === state.teams[0] && state.teams[0].players[state.active] === p;
      if (!isSprinting) p.stamina = Math.min(100, p.stamina + 12 * dt);
    }
  }
}

function drawOnePlayer(ctx, p, team, isActive, charging, charge) {
  // Bayangan.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + PLAYER_R * 0.8, PLAYER_R * 0.9, PLAYER_R * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cincin pemain aktif.
  if (isActive) {
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - PLAYER_R - 14);
    ctx.lineTo(p.x - 6, p.y - PLAYER_R - 24);
    ctx.lineTo(p.x + 6, p.y - PLAYER_R - 24);
    ctx.closePath();
    ctx.fill();
  }
  // Badan: lingkaran kit + garis bahu.
  ctx.fillStyle = team.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_R - 1.5, 0, Math.PI * 2);
  ctx.stroke();
  // Nomor punggung.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);
  // Arah hadap: garis kecil.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + p.dirX * (PLAYER_R + 5), p.y + p.dirY * (PLAYER_R + 5));
  ctx.stroke();
  // Bar charge tembakan di atas pemain aktif.
  if (isActive && charging) {
    const w = 44;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(p.x - w / 2, p.y - PLAYER_R - 34, w, 7);
    ctx.fillStyle = charge > 0.66 ? '#ff5964' : charge > 0.33 ? '#ffb703' : '#80ed99';
    ctx.fillRect(p.x - w / 2 + 1, p.y - PLAYER_R - 33, (w - 2) * charge, 5);
  }
}

export function drawPlayers(ctx, state) {
  const home = state.teams[0];
  const away = state.teams[1];
  // Gambar tim tamu dulu agar tim pemain di atas saat bertumpuk.
  away.players.forEach((p) => drawOnePlayer(ctx, p, away, false, false, 0));
  home.players.forEach((p, i) =>
    drawOnePlayer(ctx, p, home, i === state.active, state.charging, state.charge),
  );
}
