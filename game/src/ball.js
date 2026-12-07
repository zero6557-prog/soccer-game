// ball.js — fisika bola: gesekan, pantul tiang, gol, keluar lapangan, operan, tembakan.
import { PITCH, PITCH_CX, PITCH_CY, GOAL_HALF, BALL_R, clamp, dist } from './state.js';

const FRICTION = 1.4; // gesekan rumput per detik
const GRAVITY = 520; // px/detik^2 untuk bola yang naik

/** Tembak ke gawang lawan. `power` 0..1, `aimY` offset vertikal target di mulut gawang. */
export function shootBall(state, player, power, aimY) {
  const b = state.ball;
  const goalX = player.team === 0 ? PITCH.right : PITCH.left;
  const targetY = PITCH_CY + clamp(aimY, -GOAL_HALF + 12, GOAL_HALF - 12);
  const dx = goalX - player.x;
  const dy = targetY - player.y;
  const len = Math.hypot(dx, dy) || 1;
  const speed = 300 + power * 560;
  b.vx = (dx / len) * speed;
  b.vy = (dy / len) * speed;
  b.vz = power > 0.55 ? 150 + power * 160 : 40;
  b.holder = null;
  player.hasBall = false;
  b.lastTouch = player.team;
  b.outCd = 0.3; // bola lepas dari kaki penembak: jangan langsung diblok
}

/** Operan ke titik (tx, ty): bola meluncur datar dengan kecepatan sedang. */
export function passBall(state, player, tx, ty) {
  const b = state.ball;
  const dx = tx - player.x;
  const dy = ty - player.y;
  const len = Math.hypot(dx, dy) || 1;
  const speed = 430;
  b.vx = (dx / len) * speed;
  b.vy = (dy / len) * speed;
  b.vz = 30;
  b.holder = null;
  player.hasBall = false;
  b.lastTouch = player.team;
  b.outCd = 0.3; // operan lepas dari kaki pengoper: jangan langsung diblok
}

/** Rekan setim terbaik untuk dioper: paling searah dengan arah hadap pemain. */
export function bestPassTarget(state, player) {
  const mates = state.teams[player.team].players.filter((p) => p !== player);
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    const dx = m.x - player.x;
    const dy = m.y - player.y;
    const len = Math.hypot(dx, dy) || 1;
    const align = (dx / len) * player.dirX + (dy / len) * player.dirY;
    const score = align * 2 - len / 600;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

function bounceOffPost(b, px, py) {
  const d = dist(b.x, b.y, px, py);
  const minD = BALL_R + 6;
  if (d >= minD || d === 0 || b.z > 26) return;
  const nx = (b.x - px) / d;
  const ny = (b.y - py) / d;
  const dot = b.vx * nx + b.vy * ny;
  if (dot < 0) {
    b.vx -= 2 * dot * nx;
    b.vy -= 2 * dot * ny;
  }
  b.x = px + nx * minD;
  b.y = py + ny * minD;
  b.vx *= 0.85;
  b.vy *= 0.85;
}

/** Periksa gol / keluar lapangan. Mengembalikan 'goal-home' | 'goal-away' | 'out' | null. */
function checkLines(state) {
  const b = state.ball;
  const inMouth = Math.abs(b.y - PITCH_CY) < GOAL_HALF && b.z < 34;
  if (b.x < PITCH.left - 6 && inMouth) return 'goal-away';
  if (b.x > PITCH.right + 6 && inMouth) return 'goal-home';
  // Keluar garis gawang di luar mulut: tendangan gawang.
  if (b.x < PITCH.left - 6 || b.x > PITCH.right + 6) return 'out-goal-line';
  // Keluar sisi atas/bawah: lemparan ke dalam.
  if (b.y < PITCH.top - 6 || b.y > PITCH.bottom + 6) return 'out-side';
  return null;
}

/** Kembalikan bola ke lapangan setelah keluar; penguasaan untuk lawan tim penyentuh terakhir. */
function restartFromOut(state, kind) {
  const b = state.ball;
  const other = 1 - b.lastTouch;
  let x = clamp(b.x, PITCH.left + 30, PITCH.right - 30);
  let y = clamp(b.y, PITCH.top + 30, PITCH.bottom - 30);
  if (kind === 'out-goal-line') {
    x = b.lastTouch === 0 ? PITCH.left + 120 : PITCH.right - 120;
    y = PITCH_CY;
  }
  // Cari pemain lawan terdekat titik masuk.
  let best = null;
  let bestD = Infinity;
  for (const p of state.teams[other].players) {
    const d = dist(p.x, p.y, x, y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  b.x = x;
  b.y = y;
  b.z = 0;
  b.vx = 0;
  b.vy = 0;
  b.vz = 0;
  b.holder = best;
  b.lastTouch = other;
  b.outCd = 0.6;
  if (best) {
    best.hasBall = true;
    best.x = clamp(x + (other === 0 ? -14 : 14), PITCH.left, PITCH.right);
    best.y = y;
  }
}

/**
 * Update bola satu tick. Mengembalikan event: 'goal-home', 'goal-away', atau null.
 * Menangani dribble (bola ikut pemegang), curian bola, pantul tiang, dan keluar lapangan.
 */
export function updateBall(state, dt) {
  const b = state.ball;
  b.outCd = Math.max(0, b.outCd - dt);
  if (b.holder) {
    const h = b.holder;
    b.x = h.x + h.dirX * 17;
    b.y = h.y + h.dirY * 17;
    b.z = 0;
    b.vx = h.vx;
    b.vy = h.vy;
    // Lawan yang sangat dekat bisa mencuri bola.
    if (b.outCd <= 0) {
      for (const team of state.teams) {
        if (team === state.teams[h.team]) continue;
        for (const p of team.players) {
          if (p.stealCd > 0) continue;
          if (dist(p.x, p.y, b.x, b.y) < 15) {
            h.hasBall = false;
            p.hasBall = true;
            b.holder = p;
            b.lastTouch = p.team;
            p.stealCd = 0.8;
            h.stealCd = 1.0; // yang kehilangan bola tidak langsung merebut lagi
            b.outCd = 0.8;
            return null;
          }
        }
      }
    }
    return null;
  }
  // Bola bebas: integrasi + gesekan + gravitasi ketinggian.
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.z += b.vz * dt;
  if (b.z > 0) {
    b.vz -= GRAVITY * dt;
    if (b.z <= 0) {
      b.z = 0;
      b.vz = 0;
    }
  }
  const damp = Math.exp(-FRICTION * dt);
  b.vx *= damp;
  b.vy *= damp;
  if (Math.hypot(b.vx, b.vy) < 8) {
    b.vx = 0;
    b.vy = 0;
  }
  // Pantul di keempat tiang gawang.
  bounceOffPost(b, PITCH.left, PITCH_CY - GOAL_HALF);
  bounceOffPost(b, PITCH.left, PITCH_CY + GOAL_HALF);
  bounceOffPost(b, PITCH.right, PITCH_CY - GOAL_HALF);
  bounceOffPost(b, PITCH.right, PITCH_CY + GOAL_HALF);
  // Blok: bola keras yang mengenai pemain (terutama kiper) memantul dan melambat.
  // Tanpa ini kiper tidak pernah bisa menyelamatkan tembakan.
  const blockSpeed = Math.hypot(b.vx, b.vy);
  if (blockSpeed > 120 && b.outCd <= 0) {
    for (const team of state.teams) {
      for (const p of team.players) {
        if (dist(p.x, p.y, b.x, b.y) < 26) {
          b.vx *= -0.18;
          b.vy *= 0.3;
          b.vz = 80;
          b.outCd = 0.25;
          break;
        }
      }
      if (b.outCd > 0) break;
    }
  }
  const line = checkLines(state);
  if (line === 'goal-home' || line === 'goal-away') return line;
  if (line === 'out-side' || line === 'out-goal-line') {
    restartFromOut(state, line);
    return null;
  }
  // Bola pelan dekat pemain: pemain itu menguasai.
  const speed = Math.hypot(b.vx, b.vy);
  if (speed < 90 && b.outCd <= 0) {
    let best = null;
    let bestD = 19;
    for (const team of state.teams) {
      for (const p of team.players) {
        const d = dist(p.x, p.y, b.x, b.y);
        if (d < bestD) {
          bestD = d;
          best = p;
        }
      }
    }
    if (best) {
      best.hasBall = true;
      b.holder = best;
      b.lastTouch = best.team;
      b.vx = 0;
      b.vy = 0;
      b.vz = 0;
      best.stealCd = 0.7; // jeda lindung: bola tidak langsung dicuri lagi
    }
  }
  return null;
}

/** Gambar bola: bayangan di tanah + bola yang membesar saat naik. */
export function drawBall(ctx, state) {
  const b = state.ball;
  const lift = clamp(b.z / 240, 0, 1);
  const scale = 1 + lift * 0.45;
  // Bayangan tetap di tanah, mengecil saat bola naik.
  ctx.fillStyle = `rgba(0,0,0,${0.3 - lift * 0.15})`;
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + 4, BALL_R * (1 - lift * 0.3), BALL_R * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = b.y - b.z * 0.55;
  const r = BALL_R * scale;
  ctx.fillStyle = '#f8f9fa';
  ctx.beginPath();
  ctx.arc(b.x, by, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#22223b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(b.x, by, r, 0, Math.PI * 2);
  ctx.stroke();
  // Pola pentagon sederhana.
  ctx.fillStyle = '#22223b';
  ctx.beginPath();
  ctx.arc(b.x, by, r * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(34,34,59,0.75)';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.5;
    ctx.beginPath();
    ctx.arc(b.x + Math.cos(a) * r * 0.72, by + Math.sin(a) * r * 0.72, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
}
