// ── fireworks-sound ───────────────────────────────────────────────────
// Realistic *distant* firework SFX for the footer barrage only (Copy button
// stays silent). All synthesized with Web Audio — zero assets, zero delay.
// Distant character comes from three things:
//   1. soft attack + lowpassed body (air absorbs the highs),
//   2. a generated valley/city reverb (convolver) for the wide tail,
//   3. a lowpassed feedback echo for the slapback repeats.
// Mobile: Copy press calls ensureUnlock() (iOS gesture requirement).
// Web Audio ignores the hardware mute switch, so the header toggle persists.

const STORE_KEY = "fw-sound-muted";

let ctx = null;
let master = null;
let verb = null;
let verbGain = null;
let echoIn = null;
let noiseBuf = null;
let muted = false;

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

  // — Shared space: reverb + echo buses —
  verb = ctx.createConvolver();
  verb.buffer = makeImpulse(ctx);
  verbGain = ctx.createGain();
  verbGain.gain.value = 0.55;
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
  echoOut.gain.value = 0.5;
  echoIn.connect(delay);
  delay.connect(fbLp);
  fbLp.connect(fb);
  fb.connect(delay);
  fbLp.connect(echoOut);
  echoOut.connect(master);
  echoOut.connect(verb);

  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
}

/** Call from the Copy press gesture so mobile unlocks audio. */
export function ensureUnlock() {
  try {
    const c = getContext();
    if (!c) return;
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

// Connect a voice to dry + reverb + echo with per-voice sends.
function busOut(pan, wet = 0.7, echo = 0.6) {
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

/** Distant rising whistle — thin, breathy, melts into the reverb. */
export function playLaunch({ pan = 0 } = {}) {
  if (muted || document.hidden) return;
  try {
    const c = getContext();
    if (!c || c.state !== "running") {
      ensureUnlock();
      return;
    }
    const t = c.currentTime;
    const dur = rand(0.7, 1.1);
    const dest = busOut(pan, 0.8, 0.35);

    // Breathiness: looped noise through a tight sweeping bandpass.
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    src.playbackRate.value = rand(0.6, 0.9);
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = rand(9, 13);
    bp.frequency.setValueAtTime(rand(600, 900), t);
    bp.frequency.exponentialRampToValueAtTime(rand(2200, 2900), t + dur);
    // Whistle wobble: slow tremolo so it feels airborne, not synthy.
    const trem = c.createOscillator();
    trem.frequency.value = rand(18, 30);
    const tremG = c.createGain();
    tremG.gain.value = 0.35;
    const tremAmt = c.createGain();
    tremAmt.gain.value = 1;
    trem.connect(tremG);
    tremG.connect(bp.frequency);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.055, t + dur * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(dest);
    src.start(t, rand(0, 0.5));
    src.stop(t + dur + 0.05);
    trem.start(t);
    trem.stop(t + dur + 0.05);
  } catch {
    /* ignore — never break the celebration */
  }
}

/**
 * Distant burst with echoes.
 * distance 0..1 (1 = farthest): dulls the attack, lifts the reverb send.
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
    const t = c.currentTime + 0.01;
    const dest = busOut(pan, 0.55 + far * 0.5, 0.5 + far * 0.35);

    // — Sub body: slow 52→27Hz bloom, soft attack = distance —
    const osc = c.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(rand(48, 58), t);
    osc.frequency.exponentialRampToValueAtTime(rand(26, 30), t + rand(0.9, 1.2));
    const og = c.createGain();
    og.gain.setValueAtTime(0.0001, t);
    // Far booms swell in instead of punching.
    og.gain.exponentialRampToValueAtTime(0.55 * scale, t + rand(0.05, 0.1));
    og.gain.exponentialRampToValueAtTime(0.0001, t + rand(1.2, 1.7));
    osc.connect(og);
    og.connect(dest);
    osc.start(t);
    osc.stop(t + 1.8);

    // — Air bloom: lowpassed noise that opens then dulls out —
    const th = c.createBufferSource();
    th.buffer = noiseBuf;
    th.loop = true;
    th.playbackRate.value = rand(0.4, 0.6);
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    const openFreq = rand(420, 620) * (1 - far * 0.35);
    lp.frequency.setValueAtTime(openFreq, t);
    lp.frequency.exponentialRampToValueAtTime(110, t + rand(0.7, 1.0));
    const tg = c.createGain();
    tg.gain.setValueAtTime(0.0001, t);
    tg.gain.exponentialRampToValueAtTime(0.34 * scale, t + rand(0.06, 0.12));
    tg.gain.exponentialRampToValueAtTime(0.0001, t + rand(1.0, 1.4));
    th.connect(lp);
    lp.connect(tg);
    tg.connect(dest);
    th.start(t, rand(0, 0.6));
    th.stop(t + 1.6);

    // — Muted initial crack (distant shells don't snap, they thud) —
    const cr = c.createBufferSource();
    cr.buffer = noiseBuf;
    cr.playbackRate.value = rand(0.9, 1.3);
    const cbp = c.createBiquadFilter();
    cbp.type = "bandpass";
    cbp.frequency.value = rand(700, 1000);
    cbp.Q.value = 1.2;
    const cg0 = c.createGain();
    cg0.gain.setValueAtTime(0.0001, t);
    cg0.gain.exponentialRampToValueAtTime(0.12 * scale, t + 0.02);
    cg0.gain.exponentialRampToValueAtTime(0.0001, t + rand(0.1, 0.16));
    cr.connect(cbp);
    cbp.connect(cg0);
    cg0.connect(dest);
    cr.start(t, rand(0, 0.5));
    cr.stop(t + 0.3);

    // — Lingering crackle wash: faint, dull, mostly heard via echoes —
    const crackles = 9 + Math.floor(Math.random() * 6);
    for (let i = 0; i < crackles; i++) {
      const dt = rand(0.18, 1.5);
      const cd = rand(0.02, 0.05);
      const cs = c.createBufferSource();
      cs.buffer = noiseBuf;
      cs.playbackRate.value = rand(0.8, 1.4);
      const lp2 = c.createBiquadFilter();
      lp2.type = "lowpass";
      lp2.frequency.value = rand(1400, 2800) * (1 - far * 0.3);
      const cg = c.createGain();
      cg.gain.setValueAtTime(0.0001, t + dt);
      cg.gain.exponentialRampToValueAtTime(rand(0.02, 0.06) * scale, t + dt + 0.01);
      cg.gain.exponentialRampToValueAtTime(0.0001, t + dt + cd);
      cs.connect(lp2);
      lp2.connect(cg);
      cg.connect(dest);
      cs.start(t + dt, rand(0, 0.8));
      cs.stop(t + dt + cd + 0.05);
    }
  } catch {
    /* ignore — never break the celebration */
  }
}
