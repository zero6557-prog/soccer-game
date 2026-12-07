// ai.js — kecerdasan buatan: rekan setim, lawan, dan kiper.
import { PITCH, PITCH_CY, GOAL_HALF, clamp, dist } from './state.js';
import { movePlayerToward } from './players.js';
import { passBall, bestPassTarget } from './ball.js';

/** Titik formasi pemain yang digeser mengikuti bola (tim menjaga bentuk, tapi hidup). */
function shiftedAnchor(p, ball, amount) {
  return {
    x: clamp(p.hx + (ball.x - p.hx) * amount, PITCH.left + 10, PITCH.right - 10),
    y: clamp(p.hy + (ball.y - p.hy) * amount, PITCH.top + 10, PITCH.bottom - 10),
  };
}

/** Rekan setim (selain pemain aktif): jaga formasi, kejar bola lepas, tekan pembawa bola lawan. */
function updateTeammates(state, dt) {
  const home = state.teams[0];
  const b = state.ball;
  const carrier = b.holder && b.holder.team === 1 ? b.holder : null;
  home.players.forEach((p, i) => {
    if (i === state.active) return;
    if (p.role === 'gk') return;
    if (carrier) {
      // Lawan menguasai bola: rekan terdekat menekan pembawa bola.
      let nearest = null;
      let nd = Infinity;
      for (const q of home.players) {
        if (q.role === 'gk') continue;
        const d = dist(q.x, q.y, carrier.x, carrier.y);
        if (d < nd) {
          nd = d;
          nearest = q;
        }
      }
      if (nearest === p) {
        movePlayerToward(p, carrier.x, carrier.y, p.speed, dt);
        return;
      }
      const a = shiftedAnchor(p, b, 0.35);
      movePlayerToward(p, a.x, a.y, p.speed * 0.85, dt);
      return;
    }
    if (!b.holder && b.outCd <= 0) {
      // Bola lepas: rekan terdekat mengejar.
      let nearest = null;
      let nd = Infinity;
      for (const q of home.players) {
        if (q.role === 'gk') continue;
        const d = dist(q.x, q.y, b.x, b.y);
        if (d < nd) {
          nd = d;
          nearest = q;
        }
      }
      if (nearest === p) {
        movePlayerToward(p, b.x, b.y, p.speed, dt);
        return;
      }
    }
    const a = shiftedAnchor(p, b, 0.28);
    movePlayerToward(p, a.x, a.y, p.speed * 0.82, dt);
  });
}

/** Lawan: pressing ke pembawa bola, dribel + tembak saat menguasai bola. */
function updateOpponents(state, dt) {
  const away = state.teams[1];
  const b = state.ball;
  const carrier = b.holder && b.holder.team === 1 ? b.holder : null;
  away.players.forEach((p) => {
    if (p.role === 'gk') return;
    if (carrier === p) {
      // Bila ditekan rapat, oper ke rekan yang bebas (bukan dribel membabi buta).
      let presserNear = false;
      for (const q of state.teams[0].players) {
        if (dist(q.x, q.y, p.x, p.y) < 48) {
          presserNear = true;
          break;
        }
      }
      if (presserNear) {
        const mate = bestPassTarget(state, p);
        if (mate) {
          passBall(state, p, mate.x + mate.vx * 0.3, mate.y + mate.vy * 0.3);
          return;
        }
      }
      // Bawa bola ke gawang kiri (gawang Merah Senja).
      const goalY = PITCH_CY + clamp((b.y - PITCH_CY) * 0.3, -40, 40);
      movePlayerToward(p, PITCH.left + 30, goalY, p.speed * 0.88, dt);
      if (dist(p.x, p.y, PITCH.left, PITCH_CY) < 230) {
        // Tembak: arahkan ke sudut gawang yang jauh dari kiper.
        const gk = state.teams[0].players[0];
        const aimY = gk.y > PITCH_CY ? -GOAL_HALF + 10 : GOAL_HALF - 10;
        const dx = PITCH.left - p.x;
        const dy = PITCH_CY + aimY - p.y;
        const len = Math.hypot(dx, dy) || 1;
        const speed = 680;
        b.vx = (dx / len) * speed;
        b.vy = (dy / len) * speed;
        b.vz = 90;
        b.holder = null;
        p.hasBall = false;
        b.lastTouch = 1;
      }
      return;
    }
    if (carrier) {
      // Pressing: satu lawan terdekat mengejar pembawa bola.
      let nearest = null;
      let nd = Infinity;
      for (const q of away.players) {
        if (q.role === 'gk') continue;
        const d = dist(q.x, q.y, carrier.x, carrier.y);
        if (d < nd) {
          nd = d;
          nearest = q;
        }
      }
      if (nearest === p) {
        movePlayerToward(p, carrier.x, carrier.y, p.speed * 0.98, dt);
        return;
      }
      const a = shiftedAnchor(p, b, 0.35);
      movePlayerToward(p, a.x, a.y, p.speed * 0.85, dt);
      return;
    }
    // Bola lepas atau dikuasai Merah Senja: kejar bola bila paling dekat.
    let nearest = null;
    let nd = Infinity;
    for (const q of away.players) {
      if (q.role === 'gk') continue;
      const d = dist(q.x, q.y, b.x, b.y);
      if (d < nd) {
        nd = d;
        nearest = q;
      }
    }
    if (nearest === p) {
      movePlayerToward(p, b.x, b.y, p.speed, dt);
      return;
    }
    const a = shiftedAnchor(p, b, 0.3);
    movePlayerToward(p, a.x, a.y, p.speed * 0.85, dt);
  });
}

/** Kiper: berdiri di garis gawang, mengikuti posisi y bola, menutup sudut saat bola mendekat. */
function updateGoalkeepers(state, dt) {
  const b = state.ball;
  for (let t = 0; t < 2; t++) {
    const gk = state.teams[t].players[0];
    const goalX = t === 0 ? PITCH.left + 16 : PITCH.right - 16;
    const ballComing = b.holder === null && Math.hypot(b.vx, b.vy) > 240;
    let targetY;
    if (ballComing) {
      // Antisipasi titik potong garis gawang.
      const toward = t === 0 ? b.vx < 0 : b.vx > 0;
      if (toward) {
        const tt = Math.abs((goalX - b.x) / (b.vx || 1));
        targetY = b.y + b.vy * tt;
      } else {
        targetY = b.y;
      }
    } else {
      targetY = b.y;
    }
    targetY = clamp(targetY, PITCH_CY - GOAL_HALF - 26, PITCH_CY + GOAL_HALF + 26);
    const speed = ballComing ? gk.speed * 1.15 : gk.speed * 0.8;
    movePlayerToward(gk, goalX, targetY, speed, dt);
    // Kiper tidak boleh jauh dari gawangnya.
    gk.x = goalX;
  }
}

/** Update seluruh AI dalam satu tick. */
export function updateAI(state, dt) {
  updateTeammates(state, dt);
  updateOpponents(state, dt);
  updateGoalkeepers(state, dt);
}
