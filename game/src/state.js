// state.js — konstanta lapangan, helper, dan pembuatan state pertandingan.
// Satu-satunya modul bersama: semua modul lain mengimpor dari sini.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const PITCH = { left: 90, top: 110, right: 1190, bottom: 610 };
export const PITCH_CX = (PITCH.left + PITCH.right) / 2;
export const PITCH_CY = (PITCH.top + PITCH.bottom) / 2;
export const GOAL_HALF = 58;
export const GOAL_DEPTH = 26;
export const MATCH_SECONDS = 120;
export const BALL_R = 9;
export const PLAYER_R = 15;

export function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}

export function dist(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.sqrt(dx * dx + dy * dy);
}

/** RNG deterministik (mulberry32) untuk mode screenshot dan formasi. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
}

function makePlayer(team, role, num, x, y) {
  return {
    team, role, num,
    x, y, vx: 0, vy: 0,
    hx: x, hy: y,
    stamina: 100,
    speed: role === 'gk' ? 150 : 178,
    dirX: team === 0 ? 1 : -1, dirY: 0,
    hasBall: false,
    stealCd: 0,
  };
}

const HOME_COLOR = '#e8491d';
const HOME_DARK = '#8f2a10';
const AWAY_COLOR = '#1e6fd9';
const AWAY_DARK = '#0f3d7d';

/** Formasi 5v5: kiper + 2 bek + 2 penyerang. Tim 0 (Merah Senja) menyerang ke kanan. */
export function formationSpots(team) {
  const mirror = team === 1;
  const mx = (x) => (mirror ? VIEW_W - x : x);
  return [
    { role: 'gk', num: 1, x: mx(132), y: PITCH_CY },
    { role: 'df', num: 2, x: mx(380), y: 235 },
    { role: 'df', num: 3, x: mx(380), y: 485 },
    { role: 'fw', num: 9, x: mx(610), y: 300 },
    { role: 'fw', num: 10, x: mx(610), y: 420 },
  ];
}

function makeCrowd(rng) {
  const dots = [];
  const palette = ['#ffd166', '#ef476f', '#06d6a0', '#f8f9fa', '#ff9f1c', '#c77dff', '#8ecae6'];
  for (let i = 0; i < 260; i++) {
    const top = i < 130;
    dots.push({
      x: 60 + rng() * 1160,
      y: top ? 46 + rng() * 52 : 622 + rng() * 66,
      color: palette[Math.floor(rng() * palette.length)],
      phase: rng() * Math.PI * 2,
      r: 2.5 + rng() * 2.5,
    });
  }
  return dots;
}

export function createMatch(seed) {
  const rng = mulberry32(seed);
  const teams = [
    { name: 'MERAH SENJA', short: 'MSJ', color: HOME_COLOR, dark: HOME_DARK, players: [] },
    { name: 'BIRU PANTAI', short: 'BPN', color: AWAY_COLOR, dark: AWAY_DARK, players: [] },
  ];
  for (let t = 0; t < 2; t++) {
    for (const spot of formationSpots(t)) {
      teams[t].players.push(makePlayer(t, spot.role, spot.num, spot.x, spot.y));
    }
  }
  return {
    seed,
    rng,
    phase: 'menu', // menu | kickoff | play | goal | fulltime
    phaseT: 0,
    time: 0,
    clock: MATCH_SECONDS,
    score: [0, 0],
    teams,
    ball: { x: PITCH_CX, y: PITCH_CY, z: 0, vx: 0, vy: 0, vz: 0, holder: null, lastTouch: 0, outCd: 0 },
    active: 3,
    charge: 0,
    charging: false,
    crowd: makeCrowd(rng),
    confetti: [],
    goalTeam: -1,
    kickoffTeam: 0,
    winner: -1,
    shot: null,
    mouse: { x: PITCH_CX, y: PITCH_CY, down: false },
    selftest: null,
  };
}

/** Kembalikan semua pemain ke formasi; tim `kickoffTeam` memulai dari tengah. */
export function resetKickoff(state, kickoffTeam) {
  state.kickoffTeam = kickoffTeam;
  for (let t = 0; t < 2; t++) {
    const spots = formationSpots(t);
    state.teams[t].players.forEach((p, i) => {
      p.x = spots[i].x;
      p.y = spots[i].y;
      p.vx = 0;
      p.vy = 0;
      p.stamina = 100;
      p.hasBall = false;
      p.dirX = t === 0 ? 1 : -1;
      p.dirY = 0;
    });
  }
  const kicker = state.teams[kickoffTeam].players[3];
  kicker.x = PITCH_CX + (kickoffTeam === 0 ? -26 : 26);
  kicker.y = PITCH_CY - 6;
  const b = state.ball;
  b.x = PITCH_CX;
  b.y = PITCH_CY;
  b.z = 0;
  b.vx = 0;
  b.vy = 0;
  b.vz = 0;
  b.holder = kicker;
  b.lastTouch = kickoffTeam;
  b.outCd = 0;
  kicker.hasBall = true;
  state.charge = 0;
  state.charging = false;
  state.active = 3;
}
