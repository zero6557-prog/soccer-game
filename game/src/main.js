// main.js — loop game, state (menu/kickoff/play/goal/fulltime), input keyboard+mouse.
import { VIEW_W, VIEW_H, createMatch, resetKickoff, mulberry32, dist } from './state.js';
import { drawPitch } from './pitch.js';
import { moveActivePlayer, updateActivePlayer, updatePlayers, drawPlayers } from './players.js';
import { updateBall, drawBall, shootBall, passBall, bestPassTarget } from './ball.js';
import { updateAI } from './ai.js';
import { ensureAudio, playKick, playPass, playWhistle, playCheer, playClick } from './sound.js';
import {
  drawScoreboard, drawStaminaBar, drawGoalBanner, drawConfetti,
  drawMenu, drawFullTime, drawKickoffLabel,
} from './ui.js';
import { shotKind, setupShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const seed = (Date.now() % 2147483647) || 1;
const state = createMatch(seed);
resetKickoff(state, 0);

const keys = new Set();
let mouseWorld = { x: 640, y: 360 };

function toWorld(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * VIEW_W,
    y: ((clientY - rect.top) / rect.height) * VIEW_H,
  };
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = Math.floor(VIEW_W * scale) + 'px';
  canvas.style.height = Math.floor(VIEW_H * scale) + 'px';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function startMatch() {
  ensureAudio();
  resetKickoff(state, 0);
  state.phase = 'kickoff';
  state.phaseT = 0;
  state.clock = 120;
  state.score = [0, 0];
  state.winner = -1;
  playWhistle(1);
}

function endMatch() {
  state.phase = 'fulltime';
  state.phaseT = 0;
  state.winner = state.score[0] > state.score[1] ? 0 : state.score[1] > state.score[0] ? 1 : -1;
  playWhistle(3);
}

function onGoal(scoringTeam) {
  state.score[scoringTeam]++;
  state.goalTeam = scoringTeam;
  state.phase = 'goal';
  state.phaseT = 0;
  state.charging = false;
  state.charge = 0;
  spawnCelebration();
  playCheer();
  playWhistle(2);
}

function spawnCelebration() {
  const colors = ['#ffe066', '#ef476f', '#06d6a0', '#118ab2', '#ff9f1c', '#c77dff'];
  state.confetti = [];
  for (let i = 0; i < 110; i++) {
    state.confetti.push({
      x: 640 + (state.rng() - 0.5) * 760,
      y: 120 + state.rng() * 200,
      vx: (state.rng() - 0.5) * 70,
      vy: 40 + state.rng() * 70,
      rot: state.rng() * Math.PI * 2,
      s: 6 + state.rng() * 7,
      color: colors[Math.floor(state.rng() * colors.length)],
    });
  }
}

function doShoot() {
  const p = state.teams[0].players[state.active];
  if (!p || !p.hasBall) return;
  const aimY = (keys.has('ArrowUp') || keys.has('KeyW') ? -34 : 0)
    + (keys.has('ArrowDown') || keys.has('KeyS') ? 34 : 0);
  shootBall(state, p, Math.max(0.15, state.charge), aimY);
  playKick(state.charge);
  state.charge = 0;
  state.charging = false;
}

function doPass(targetX, targetY) {
  const p = state.teams[0].players[state.active];
  if (!p || !p.hasBall) return;
  let tx = targetX;
  let ty = targetY;
  if (tx === undefined) {
    const mate = bestPassTarget(state, p);
    if (!mate) return;
    tx = mate.x + mate.vx * 0.25;
    ty = mate.y + mate.vy * 0.25;
  }
  passBall(state, p, tx, ty);
  playPass();
}

window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  ensureAudio();
  if (state.phase === 'menu' && (e.code === 'Enter' || e.code === 'Space')) {
    playClick();
    startMatch();
    return;
  }
  if (state.phase === 'fulltime' && e.code === 'KeyR') {
    playClick();
    startMatch();
    return;
  }
  if (state.phase !== 'play') return;
  if (e.code === 'Space') {
    const p = state.teams[0].players[state.active];
    if (p && p.hasBall) state.charging = true;
  }
  if (e.code === 'KeyX') doPass();
});
window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (e.code === 'Space' && state.charging) doShoot();
});
canvas.addEventListener('mousemove', (e) => {
  mouseWorld = toWorld(e.clientX, e.clientY);
});
canvas.addEventListener('mousedown', (e) => {
  ensureAudio();
  mouseWorld = toWorld(e.clientX, e.clientY);
  if (state.phase === 'menu') {
    playClick();
    startMatch();
    return;
  }
  if (state.phase === 'play') doPass(mouseWorld.x, mouseWorld.y);
});

function readInput() {
  let dx = 0;
  let dy = 0;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) dx -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) dx += 1;
  if (keys.has('KeyW') || keys.has('ArrowUp')) dy -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) dy += 1;
  const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
  return { dx, dy, sprint };
}

function updateConfetti(dt) {
  for (const c of state.confetti) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.vy += 60 * dt;
    c.rot += dt * 3;
  }
  state.confetti = state.confetti.filter((c) => c.y < VIEW_H + 20);
}

function update(dt) {
  state.time += dt;
  if (state.phase === 'menu' || state.phase === 'fulltime') return;
  if (state.phase === 'kickoff') {
    state.phaseT += dt;
    if (state.phaseT >= 1.1) {
      state.phase = 'play';
      state.phaseT = 0;
    }
    return;
  }
  if (state.phase === 'goal') {
    state.phaseT += dt;
    updateConfetti(dt);
    updateBall(state, dt);
    if (state.phaseT >= 2.6) {
      resetKickoff(state, 1 - state.goalTeam);
      state.phase = 'kickoff';
      state.phaseT = 0;
    }
    return;
  }
  // phase === 'play'
  state.clock -= dt;
  if (state.clock <= 0) {
    state.clock = 0;
    endMatch();
    return;
  }
  if (state.charging) {
    state.charge = Math.min(1, state.charge + dt / 0.9);
    const p = state.teams[0].players[state.active];
    if (!p || !p.hasBall) {
      state.charging = false;
      state.charge = 0;
    }
  }
  const input = readInput();
  updateActivePlayer(state);
  const sprinting = moveActivePlayer(state, input.dx, input.dy, input.sprint, dt);
  updateAI(state, dt);
  updatePlayers(state, dt, sprinting);
  const event = updateBall(state, dt);
  if (event === 'goal-home') onGoal(0);
  else if (event === 'goal-away') onGoal(1);
}

function render() {
  drawPitch(ctx, state);
  drawPlayers(ctx, state);
  drawBall(ctx, state);
  if (state.phase === 'goal') drawConfetti(ctx, state);
  if (state.phase !== 'menu') {
    drawScoreboard(ctx, state);
    drawStaminaBar(ctx, state);
  }
  if (state.phase === 'menu') drawMenu(ctx, state);
  else if (state.phase === 'kickoff') drawKickoffLabel(ctx, state);
  else if (state.phase === 'goal') drawGoalBanner(ctx, state);
  else if (state.phase === 'fulltime') drawFullTime(ctx, state);
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000));
  last = now;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

/**
 * Self-test headless (?selftest=1): jalankan 1200 tick simulasi dengan input
 * skrip (kejar bola, tembak saat dekat gawang), lalu tulis hasilnya ke DOM.
 */
function runSelfTest() {
  startMatch();
  state.phase = 'play';
  const shortClock = new URLSearchParams(window.location.search).get('clock');
  if (shortClock) state.clock = parseFloat(shortClock) || 120;
  let goals = 0;
  // Main lewat jalur input asli: isi `keys` seolah tombol WASD ditekan.
  const pressToward = (tx, ty) => {
    keys.clear();
    const p = state.teams[0].players[state.active];
    if (!p) return;
    if (tx - p.x > 20) keys.add('KeyD');
    if (tx - p.x < -20) keys.add('KeyA');
    if (ty - p.y > 20) keys.add('KeyS');
    if (ty - p.y < -20) keys.add('KeyW');
  };
  for (let step = 0; step < 1200; step++) {
    const dt = 1 / 60;
    const p = state.teams[0].players[state.active];
    const b = state.ball;
    // Kejar bola; bila menguasai, giring ke gawang kanan lalu tembak.
    // Bila ditekan rapat, oper dulu.
    if (p && p.hasBall) {
      let pressed = false;
      for (const q of state.teams[1].players) {
        if (dist(q.x, q.y, p.x, p.y) < 48) {
          pressed = true;
          break;
        }
      }
      if (pressed) {
        keys.clear();
        doPass();
      } else if (p.x > 900) {
        keys.clear();
        // Tembak ke sudut jauh dari kiper lawan.
        const gk = state.teams[1].players[0];
        const aimY = gk.y > 360 ? -46 : 46;
        shootBall(state, p, 0.9, aimY);
      } else {
        pressToward(1150, 360);
      }
    } else if (p) {
      pressToward(b.x, b.y);
    }
    const before = state.score[0] + state.score[1];
    update(dt);
    const after = state.score[0] + state.score[1];
    if (after > before) goals++;
    if (state.phase === 'fulltime') break;
  }
  keys.clear();
  const el = document.getElementById('selftest');
  el.textContent = 'SELFTEST score=' + state.score[0] + '-' + state.score[1]
    + ' clock=' + state.clock.toFixed(1)
    + ' phase=' + state.phase
    + ' goals=' + goals;
  document.title = el.textContent;
}

// Mode screenshot: susun adegan, gambar sekali, jangan jalankan loop acak.
const kind = shotKind();
if (kind) {
  state.rng = mulberry32(20261207);
  state.crowd = createMatch(20261207).crowd;
  setupShot(state, kind);
  render();
  document.title = 'SHOT ' + kind;
} else if (new URLSearchParams(window.location.search).get('selftest') === '1') {
  runSelfTest();
  render();
} else {
  requestAnimationFrame(loop);
}
