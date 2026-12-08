// sound.js — efek suara sintetis WebAudio saja: peluit, tendangan, sorakan.
// Tanpa file audio eksternal, tanpa network. Diam bila AudioContext belum diizinkan.
let ctx = null;

export function ensureAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
  } catch (e) {
    ctx = null;
  }
}

function tone(freq, dur, type, gain, when) {
  if (!ctx) return;
  try {
    const t0 = ctx.currentTime + (when || 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain || 0.15, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch (e) {
    /* abaikan */
  }
}

function noiseBurst(dur, gain, filterFreq) {
  if (!ctx) return;
  try {
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq || 900;
    filter.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain || 0.2, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(t0);
  } catch (e) {
    /* abaikan */
  }
}

/** Tendangan: bunyi "thump" rendah, makin keras makin kuat. */
export function playKick(power) {
  tone(150 + power * 60, 0.09, 'sine', 0.25 + power * 0.2);
  noiseBurst(0.06, 0.12 + power * 0.12, 500);
}

/** Operan: ketukan pendek. */
export function playPass() {
  tone(220, 0.06, 'triangle', 0.12);
}

/** Peluit: `times` tiupan pendek (1 = mulai, 2 = gol, 3 = akhir). */
export function playWhistle(times) {
  const n = times || 1;
  for (let i = 0; i < n; i++) {
    tone(2350, 0.22, 'square', 0.06, i * 0.3);
    tone(2480, 0.22, 'square', 0.05, i * 0.3);
  }
  if (n >= 3) tone(2350, 0.5, 'square', 0.07, n * 0.3);
}

/** Sorakan penonton: noise ramai yang membesar lalu reda. */
export function playCheer() {
  noiseBurst(1.4, 0.22, 1100);
  noiseBurst(1.1, 0.14, 700);
}

/** Klik menu. */
export function playClick() {
  tone(660, 0.05, 'triangle', 0.1);
}
