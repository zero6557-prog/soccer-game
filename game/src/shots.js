// shots.js — mode screenshot deterministik via ?shot=start|play|goal|end.
// Seed tetap, tanpa animasi acak: setiap shot selalu merender adegan yang sama.
import { PITCH, PITCH_CX, PITCH_CY, resetKickoff } from './state.js';

export function shotKind() {
  try {
    const q = new URLSearchParams(window.location.search).get('shot');
    return q === 'start' || q === 'play' || q === 'goal' || q === 'end' ? q : null;
  } catch (e) {
    return null;
  }
}

const CONFETTI_COLORS = ['#ffe066', '#ef476f', '#06d6a0', '#118ab2', '#ff9f1c', '#c77dff'];

function spawnConfetti(state, count) {
  state.confetti = [];
  for (let i = 0; i < count; i++) {
    state.confetti.push({
      x: PITCH_CX + (state.rng() - 0.5) * 700,
      y: 140 + state.rng() * 260,
      vx: (state.rng() - 0.5) * 60,
      vy: 30 + state.rng() * 60,
      rot: state.rng() * Math.PI * 2,
      s: 6 + state.rng() * 7,
      color: CONFETTI_COLORS[Math.floor(state.rng() * CONFETTI_COLORS.length)],
    });
  }
}

/** Susun state pertandingan untuk satu shot. Dipanggil sekali saat halaman dimuat. */
export function setupShot(state, kind) {
  state.shot = kind;
  state.time = 12.4; // waktu tetap agar penonton & banner stabil
  if (kind === 'start') {
    resetKickoff(state, 0);
    state.phase = 'kickoff';
    state.phaseT = 0.4;
    state.clock = 120;
    state.score = [0, 0];
  } else if (kind === 'play') {
    resetKickoff(state, 0);
    state.phase = 'play';
    state.clock = 83;
    state.score = [1, 0];
    // Adegan tengah lapangan: penyerang Merah Senja menggiring bola ke gawang kanan.
    const fw = state.teams[0].players[4];
    fw.x = 780;
    fw.y = 330;
    fw.dirX = 0.9;
    fw.dirY = -0.2;
    fw.hasBall = true;
    state.ball.holder = fw;
    state.ball.x = fw.x + 17;
    state.ball.y = fw.y - 3;
    state.ball.lastTouch = 0;
    const mate = state.teams[0].players[3];
    mate.x = 640;
    mate.y = 430;
    const opp = state.teams[1].players[2];
    opp.x = 830;
    opp.y = 300;
    const opp2 = state.teams[1].players[4];
    opp2.x = 700;
    opp2.y = 250;
    const gk = state.teams[1].players[0];
    gk.x = PITCH.right - 16;
    gk.y = 350;
    state.active = 4;
    state.charging = true;
    state.charge = 0.55;
  } else if (kind === 'goal') {
    resetKickoff(state, 0);
    state.phase = 'goal';
    state.phaseT = 0.9;
    state.clock = 65;
    state.score = [1, 0];
    state.goalTeam = 0;
    // Bola sudah di dalam jaring kanan.
    state.ball.holder = null;
    state.ball.x = PITCH.right + 12;
    state.ball.y = PITCH_CY - 14;
    state.ball.z = 6;
    state.ball.vx = 0;
    state.ball.vy = 0;
    const scorer = state.teams[0].players[4];
    scorer.x = PITCH.right - 120;
    scorer.y = PITCH_CY - 40;
    spawnConfetti(state, 90);
  } else if (kind === 'end') {
    resetKickoff(state, 0);
    state.phase = 'fulltime';
    state.phaseT = 1.2;
    state.clock = 0;
    state.score = [2, 1];
    state.winner = 0;
    state.ball.holder = null;
    state.ball.x = PITCH_CX;
    state.ball.y = PITCH_CY;
  }
  // Selesai: beri tahu pengambil screenshot bahwa frame sudah siap.
  window.__shotReady = true;
}
