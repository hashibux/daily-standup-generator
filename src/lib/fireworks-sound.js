// ── fireworks-sound ───────────────────────────────────────────────────
// Sampled firework SFX for the footer barrage only (Copy button stays
// silent). Real recordings, preloaded + decoded once, then played through
// a shared city-space bus (generated reverb + slapback echo) with random
// pitch/pan/gain per hit so the 5s barrage never sounds looped.
//
// Sources (see README for full attribution):
// - boom-distant-a: "Large firework, distant boom, long echo" by
//   Dan_AudioFile, Freesound (CC-BY 4.0)
// - boom-distant-b / whistle-whoosh / crackle-fizz: Sonilo (free, no credit)
// If a sample hasn't loaded yet (slow network), a quiet synth fallback
// covers the hit so the celebration never goes silent.
//
// Mobile: Copy press calls ensureUnlock() (iOS gesture requirement).
// Web Audio ignores the hardware mute switch, so the header toggle persists.

import boomAUrl from "../assets/sfx/boom-distant-a.mp3";
import boomBUrl from "../assets/sfx/boom-distant-b.mp3";
import whistleUrl from "../assets/sfx/whistle-whoosh.mp3";
import crackleUrl from "../assets/sfx/crackle-fizz.mp3";

const STORE_KEY = "fw-sound-muted";

let ctx = null;
let master = null;
let verb = null;
let verbGain = null;
let echoIn = null;
let synthNoise = null;
let muted = false;
const bufs = { boomA: null, boomB: null, whistle: null, crackle: null };
let preloading = false;

try {
  muted = localStorage.getItem(STORE_KEY) === "1";
} catch {
  muted = false;
}

export function isMuted() {
  return muted;
}

export function setMuted(m) {
  muted = !!m;
  try {
    localStorage.setItem(STORE_KEY, muted ? "1" : "0");
  } catch {
    /* private mode — ignore */
  }
  if (master && ctx) {
    master.gain.setTargetAtTime(muted ? 0 : 0.85, ctx.currentTime, 0.03);
  }
}

const rand = (a, b) => a + Math.random() * (b - a);

function makeImpulse(c, seconds = 2.8, decay = 2.6) {
  const rate = c.sampleRate;
  const len = Math.floor(rate * seconds);
  const buf = c.createBuffer(2, len, rate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
  }
  return buf;
}

function getContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC({ latencyHint: "interactive" });

  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.85;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -20;
  comp.knee.value = 22;
  comp.ratio.value = 10;
  comp.attack.value = 0.004;
  comp.release.value = 0.3;
  master.connect(comp);
  comp.connect(ctx.destination);

  verb = ctx.createConvolver();
  verb.buffer = makeImpulse(ctx);
  verbGain = ctx.createGain();
  verbGain.gain.value = 0.5;
  verb.connect(verbGain);
  verbGain.connect(master);

  // Echo slapback: 310ms, lowpassed feedback so repeats get duller.
  echoIn = ctx.createGain();
  echoIn.gain.value = 1;
  const delay = ctx.createDelay(1.2);
  delay.delayTime.value = 0.31;
  const fb = ctx.createGain();
  fb.gain.value = 0.42;
  const fbLp = ctx.createBiquadFilter();
  fbLp.type = "lowpass";
  fbLp.frequency.value = 850;
  const echoOut = ctx.createGain();
  echoOut.gain.value = 0.45;
  echoIn.connect(delay);
  delay.connect(fbLp);
  fbLp.connect(fb);
  fb.connect(delay);
  fbLp.connect(echoOut);
  echoOut.connect(master);
  echoOut.connect(verb);

  synthNoise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = synthNoise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
}

/** Start fetching + decoding samples. Safe to call repeatedly. */
export function preloadSfx() {
  try {
    const c = getContext();
    if (!c || preloading) return;
    preloading = true;
    const jobs = [
      ["boomA", boomAUrl],
      ["boomB", boomBUrl],
      ["whistle", whistleUrl],
      ["crackle", crackleUrl],
    ];
    jobs.forEach(([key, url]) => {
      fetch(url)
        .then((r) => {
          if (!r.ok) throw new Error(`sfx ${r.status}`);
          return r.arrayBuffer();
        })
        .then((ab) => c.decodeAudioData(ab))
        .then((buf) => {
          bufs[key] = buf;
        })
        .catch(() => {
          /* keep synth fallback for this slot */
        });
    });
  } catch {
    /* no audio — visuals still celebrate */
  }
}

/** Call from the Copy press gesture so mobile unlocks audio. */
export function ensureUnlock() {
  try {
    const c = getContext();
    if (!c) return;
    preloadSfx();
    if (c.state === "suspended") void c.resume();
  } catch {
    /* no audio — visuals still celebrate */
  }
}

const recentBursts = [];
function burstGainScale() {
  const now = performance.now();
  while (recentBursts.length && now - recentBursts[0] > 600) recentBursts.shift();
  recentBursts.push(now);
  if (recentBursts.length > 10) return 0.38;
  if (recentBursts.length > 6) return 0.6;
  return 1;
}

function panNode(pan) {
  if (!ctx.createStereoPanner) return null;
  const p = ctx.createStereoPanner();
  p.pan.value = Math.max(-1, Math.min(1, pan || 0));
  return p;
}

// One voice into dry + reverb + echo.
function busOut(pan, wet = 0.5, echo = 0.4) {
  const p = panNode(pan);
  const dry = ctx.createGain();
  dry.gain.value = 1;
  const wetG = ctx.createGain();
  wetG.gain.value = wet;
  const echoG = ctx.createGain();
  echoG.gain.value = echo;
  if (p) {
    dry.connect(p);
    p.connect(master);
  } else {
    dry.connect(master);
  }
  wetG.connect(verb);
  echoG.connect(echoIn);
  return dry;
}

/** Play a decoded sample with per-hit variation. Returns true if played. */
function playSample(buf, { pan = 0, gain = 0.5, rate = 1, at = 0, wet = 0.5, echo = 0.4, lowpass = 0 } = {}) {
  if (!buf) return false;
  const c = ctx;
  const t = c.currentTime + at;
  const src = c.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = rate;
  const dest = busOut(pan, wet, echo);
  let head = src;
  if (lowpass > 0) {
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = lowpass;
    src.connect(lp);
    head = lp;
  }
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.001, gain), t + 0.02);
  // Let the recording's own tail ring; gentle fade at the very end.
  const stopAt = t + buf.duration / rate + 0.1;
  g.gain.setValueAtTime(Math.max(0.001, gain), stopAt - 0.15);
  g.gain.exponentialRampToValueAtTime(0.0001, stopAt);
  head.connect(g);
  g.connect(dest);
  src.start(t);
  src.stop(stopAt + 0.05);
  return true;
}

// — Quiet synth fallback (only used before samples finish loading) —
function synthBurst(scale, pan) {
  const c = ctx;
  const t = c.currentTime;
  const dest = busOut(pan, 0.7, 0.5);
  const osc = c.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(rand(48, 58), t);
  osc.frequency.exponentialRampToValueAtTime(28, t + 1.0);
  const og = c.createGain();
  og.gain.setValueAtTime(0.0001, t);
  og.gain.exponentialRampToValueAtTime(0.4 * scale, t + 0.08);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
  osc.connect(og);
  og.connect(dest);
  osc.start(t);
  osc.stop(t + 1.5);
}

/** Distant rising whistle on every rocket launch. */
export function playLaunch({ pan = 0 } = {}) {
  if (muted || document.hidden) return;
  try {
    const c = getContext();
    if (!c || c.state !== "running") {
      ensureUnlock();
      return;
    }
    // Thin them out: most launches stay silent, the few that sound are
    // quiet and vary randomly — a whistle on every rocket gets tiring.
    if (Math.random() < 0.62) return;
    const ok = playSample(bufs.whistle, {
      pan,
      gain: rand(0.03, 0.08),
      rate: rand(0.94, 1.1),
      wet: 0.6,
      echo: 0.3,
    });
    if (!ok) preloadSfx();
  } catch {
    /* ignore — never break the celebration */
  }
}

/**
 * Distant burst with echoes. Picks one of two boom takes per hit so the
 * barrage doesn't loop, then scatters the crackle behind it.
 */
export function playBurst({ pan = 0, intensity = 1, distance = 0.75 } = {}) {
  if (muted || document.hidden) return;
  try {
    const c = getContext();
    if (!c || c.state !== "running") {
      ensureUnlock();
      return;
    }
    const far = Math.max(0, Math.min(1, distance));
    const scale = burstGainScale() * Math.max(0.6, Math.min(1.35, intensity));
    const boom = Math.random() < 0.65 ? bufs.boomA : bufs.boomB;
    const played = playSample(boom, {
      pan,
      // Softened from 0.55: the recordings are already compressed and the
      // reverb/echo tail carries them, so a lower dry gain still reads.
      gain: 0.2 * scale,
      rate: rand(0.92, 1.08),
      wet: 0.3 + far * 0.3,
      echo: 0.28 + far * 0.3,
      lowpass: 5200 - far * 3400,
    });
    if (!played) {
      synthBurst(scale, pan);
      preloadSfx();
      return;
    }
    // Crackle wash behind the boom — quiet, slightly delayed, dull.
    playSample(bufs.crackle, {
      pan: pan * 0.7 + rand(-0.15, 0.15),
      gain: rand(0.06, 0.12) * scale,
      rate: rand(0.9, 1.25),
      at: rand(0.15, 0.55),
      wet: 0.5,
      echo: 0.45,
      lowpass: 3800 - far * 1600,
    });
  } catch {
    /* ignore — never break the celebration */
  }
}
