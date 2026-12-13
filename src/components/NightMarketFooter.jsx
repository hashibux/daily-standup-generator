import "./NightMarketFooter.css";
import streetscape from "../assets/night-market-streetscape.webp";
import { playBurst, playLaunch } from "../lib/fireworks-sound";

// ── NightMarketFooter ───────────────────────────────────────────────
// Animated night-market streetscape: storefront lights always flicker,
// and a 5-second firework barrage fires when the Copy button dispatches
// `nm-celebrate` on window. Canvas-based, pauses when off-screen,
// still frame for prefers-reduced-motion.
const BASE_W = 2048;
const WARM = [255, 196, 96];
const LAMP = [255, 160, 60];
const STRING = [255, 205, 130];
const RED = [255, 50, 50];

// Warm light clusters measured from the artwork (x, y, weight). Weight is
// the cluster's pixel mass: it drives the flicker radius. The tallest
// antenna in the skyline carries the red beacon.
const LIGHTS = [
  [1873, 333, 6], [1827, 334, 22], [349, 335, 10], [289, 336, 9], [1393, 337, 11],
  [991, 340, 23], [1229, 343, 36], [524, 347, 14], [1508, 348, 7], [1205, 349, 39],
  [1297, 349, 8], [681, 350, 10], [155, 351, 7], [493, 353, 11], [1067, 368, 9],
  [219, 374, 6], [1515, 409, 7], [1623, 417, 7], [1566, 425, 9], [119, 430, 39],
  [1345, 434, 13], [804, 435, 76], [1327, 436, 86], [1852, 440, 10], [1882, 440, 55],
  [1906, 451, 17], [329, 481, 16], [1772, 481, 61], [1798, 481, 43], [1513, 485, 24],
  [283, 486, 31], [1709, 487, 55], [802, 488, 73], [524, 490, 106], [1350, 503, 17],
  [245, 506, 7], [737, 508, 64], [1248, 510, 9], [1545, 510, 16], [1202, 513, 64],
  [1798, 519, 20], [1649, 523, 25], [1709, 523, 17], [1762, 534, 42], [104, 565, 21],
  [976, 572, 10], [105, 578, 10], [1143, 581, 7], [971, 626, 31],
];
const BEACON = [1451, 193];
const PALETTE = ["#ff4d6d", "#ffd166", "#06d6a0", "#4cc9f0", "#f72585", "#ffffff", "#ff9f1c", "#b388ff"];

const rnd = (a, b) => a + (b - a) * Math.random();
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

function makeLights() {
  const out = [];
  const add = (x, y, r, c, base) => {
    out.push({
      x, y, r, c,
      base: base ?? rnd(0.9, 1.05),
      sp1: rnd(1.2, 3.5), sp2: rnd(4, 10), p1: rnd(0, 6.283), p2: rnd(0, 6.283),
      dip: 0, nextDip: rnd(1, 8),
    });
  };
  LIGHTS.forEach(([x, y, n]) => {
    const r = Math.min(15, Math.max(6, 5 + Math.sqrt(n)));
    const c = n >= 50 ? LAMP : y < 400 && n <= 16 ? STRING : WARM;
    add(x, y, r, c);
  });
  add(BEACON[0], BEACON[1], 6, RED, 1);
  return out;
}

// Key out the night sky by flood-filling from the top edge, so only
// connected sky becomes transparent and rockets rise from behind the skyline.
function keyImage(img, w, h, tol) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const cx = c.getContext("2d");
  cx.drawImage(img, 0, 0);
  const d = cx.getImageData(0, 0, w, h);
  const pix = d.data;
  const sr = pix[0], sg = pix[1], sb = pix[2];
  const t2 = tol * tol;
  const limit = Math.floor(h * 0.66);
  const n = w * h;
  const seen = new Uint8Array(n);
  const stack = new Int32Array(n);
  let sp = 0;
  const sky = (i) => {
    const j = i * 4;
    const dr = pix[j] - sr, dg = pix[j + 1] - sg, db = pix[j + 2] - sb;
    return dr * dr + dg * dg + db * db <= t2;
  };
  const push = (i) => { if (!seen[i] && sky(i)) { seen[i] = 1; stack[sp++] = i; } };
  for (let x = 0; x < w; x++) push(x);
  while (sp > 0) {
    const i = stack[--sp];
    const px = i % w, py = (i - px) / w;
    if (px > 0) push(i - 1);
    if (px < w - 1) push(i + 1);
    if (py > 0) push(i - w);
    if (py + 1 < limit) push(i + w);
  }
  for (let k = 0; k < n; k++) if (seen[k]) pix[k * 4 + 3] = 0;
  cx.putImageData(d, 0, 0);
  return c;
}

import { useEffect, useRef } from "react";

export default function NightMarketFooter() {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    let ro = null;
    let io = null;
    let destroyed = false;
    const rockets = [];
    const sparks = [];
    // No ambient fireworks: the sky stays quiet until Copy is pressed,
    // then the footer fires a 5-second barrage (see the nm-celebrate
    // listener below). Screen width (not element width — the mobile
    // cinematic crop makes the element wider than the viewport) picks
    // the lighter phone tuning.
    const small = window.innerWidth < 640;
    const barrageRate = small ? 7 : 10;
    const barrageMax = small ? 8 : 14;
    const gravity = 260;
    // Wall-clock end of the current barrage (seconds, performance.now
    // based so a paused/off-screen footer still plays the remainder
    // when it scrolls back into view).
    let celebrateUntil = -Infinity;

    const fw = document.createElement("canvas");
    fw.className = "nm-fw";
    const cv = document.createElement("canvas");
    cv.className = "nm-img";
    el.appendChild(fw);
    el.appendChild(cv);
    const fctx = fw.getContext("2d");
    const ictx = cv.getContext("2d");

    const reduce =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    let state = null;
    let visible = true;
    let last = 0;

    const pick = () => PALETTE[Math.floor(Math.random() * PALETTE.length)];

    const makeDim = (src, L) => {
      const S = L.S;
      const orig = document.createElement("canvas");
      orig.width = orig.height = S;
      const o = orig.getContext("2d");
      o.drawImage(src, L.x0, L.y0, S, S, 0, 0, S, S);
      const cnv = document.createElement("canvas");
      cnv.width = cnv.height = S;
      const g = cnv.getContext("2d");
      g.drawImage(orig, 0, 0);
      g.globalCompositeOperation = "multiply";
      const rg = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
      rg.addColorStop(0, "rgb(90,85,95)");
      rg.addColorStop(0.6, "rgb(200,200,210)");
      rg.addColorStop(1, "rgb(255,255,255)");
      g.fillStyle = rg;
      g.fillRect(0, 0, S, S);
      g.globalCompositeOperation = "destination-in";
      g.drawImage(orig, 0, 0);
      return cnv;
    };

    const sizeCanvases = () => {
      if (!state) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = Math.round(el.clientWidth * dpr);
      if (!W) return;
      const H = Math.round((W * state.nh) / state.nw);
      cv.width = fw.width = W;
      cv.height = fw.height = H;
      state.k = W / state.nw;
      ictx.setTransform(state.k, 0, 0, state.k, 0, 0);
      fctx.setTransform(state.k, 0, 0, state.k, 0, 0);
      ictx.clearRect(0, 0, state.nw, state.nh);
      ictx.drawImage(state.src, 0, 0, state.nw, state.nh);
    };

    const brightness = (L, t, dt) => {
      if (L.dip <= 0 && t > L.nextDip) {
        L.dip = rnd(0.04, 0.18);
        L.nextDip = t + rnd(4, 20);
      }
      if (L.dip > 0) { L.dip -= dt; return 0.25; }
      return L.base * (0.9 + 0.07 * Math.sin(t * L.sp1 + L.p1) + 0.05 * Math.sin(t * L.sp2 + L.p2));
    };

    const animateLights = (dt) => {
      const s = state, arr = s.lights, t = s.t;
      for (let i = 0; i < arr.length; i++) {
        const l = arr[i];
        l.b = brightness(l, t, dt);
        l.dim = Math.min(1, Math.max(0, 1 - l.b));
        l.glow = Math.max(0, l.b - 1) * 0.6;
        ictx.clearRect(l.x0, l.y0, l.S, l.S);
        ictx.drawImage(s.src, l.x0, l.y0, l.S, l.S, l.x0, l.y0, l.S, l.S);
      }
      for (let i = 0; i < arr.length; i++) {
        const l = arr[i];
        if (l.dim > 0.02) {
          ictx.globalAlpha = l.dim;
          ictx.drawImage(l.dimCanvas, l.x0, l.y0);
        }
      }
      ictx.globalAlpha = 1;
      ictx.globalCompositeOperation = "lighter";
      for (let i = 0; i < arr.length; i++) {
        const l = arr[i];
        if (l.glow > 0.01) {
          const g = ictx.createRadialGradient(l.px, l.py, 0, l.px, l.py, l.S / 2);
          g.addColorStop(0, rgba(l.c, l.glow));
          g.addColorStop(1, rgba(l.c, 0));
          ictx.fillStyle = g;
          ictx.fillRect(l.x0, l.y0, l.S, l.S);
        }
      }
      ictx.globalCompositeOperation = "source-over";
    };

    const launch = () => {
      const s = state, g = gravity * s.sc;
      // Rockets start hidden behind the buildings and burst in the
      // cropped sky band. On phones the sky is trimmed harder, so bursts
      // aim lower — blooming right over the rooftops where the bright
      // cores stay well clear of the crop line.
      const y0 = s.nh * 0.75;
      const ty = small
        ? s.nh * (0.20 + 0.14 * Math.random())
        : s.nh * (0.15 + 0.25 * Math.random());
      const x = s.nw * (0.05 + 0.9 * Math.random());
      rockets.push({
        x, y: y0,
        vx: rnd(-5, 5) * s.sc,
        vy: -Math.sqrt(2 * g * (y0 - ty)),
        ty, col: pick(),
      });
      // Synced whistle — same frame as the visual launch.
      playLaunch({ pan: (x / s.nw) * 2 - 1 });
    };

    const burst = (x, y, col) => {
      const s = state, sc = s.sc;
      const style = Math.random();
      const n = Math.floor(rnd(110, 170));
      const col2 = Math.random() < 0.3 ? pick() : null;
      // Slightly larger shells on phones so the tighter sky still
      // reads full during the barrage.
      const boost = small ? 1.15 : 1;
      const speed = sc * (style < 0.33 ? 150 : style < 0.66 ? 210 : 110) * boost;
      const willow = style > 0.66;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = speed * rnd(0.35, 1);
        sparks.push({
          x, y, px: x, py: y,
          vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
          life: 0, max: willow ? rnd(2.2, 3.0) : rnd(1.5, 2.2),
          col: col2 && i % 2 ? col2 : col,
          size: rnd(2.4, 3.8) * sc * (small ? 1.15 : 1),
          drag: willow ? 0.55 : 0.35,
          gw: willow ? 0.35 : 1,
        });
      }
      // Synced boom — same frame as the visual burst. Louder for bigger
      // shells, panned by sky position. Higher shells read as more distant.
      playBurst({
        pan: (x / s.nw) * 2 - 1,
        intensity: (n / 140) * boost,
        distance: Math.max(0, Math.min(1, 1 - y / s.nh)),
      });
    };

    const animateFireworks = (dt, celebrating) => {
      const s = state, sc = s.sc, g = gravity * sc;
      fctx.globalCompositeOperation = "source-over";
      fctx.clearRect(0, 0, s.nw, s.nh);
      if (celebrating && rockets.length < barrageMax && Math.random() < barrageRate * dt) launch();
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.vy += g * dt;
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        sparks.push({ x: r.x, y: r.y, px: r.x, py: r.y, vx: 0, vy: 0, life: 0, max: 0.3, col: r.col, size: 0.9 * sc, drag: 1, gw: 0 });
        fctx.globalAlpha = 1;
        fctx.fillStyle = r.col;
        fctx.beginPath(); fctx.arc(r.x, r.y, 3 * sc, 0, Math.PI * 2); fctx.fill();
        if (r.vy >= 0 || r.y <= r.ty) {
          burst(r.x, r.y, r.col);
          rockets.splice(i, 1);
        }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.life += dt;
        if (p.life > p.max) { sparks.splice(i, 1); continue; }
        const k = Math.pow(p.drag, dt);
        p.vx *= k; p.vy *= k;
        p.vy += g * p.gw * dt;
        p.px = p.x; p.py = p.y;
        p.x += p.vx * dt; p.y += p.vy * dt;
        const a = 1 - p.life / p.max;
        fctx.globalAlpha = a;
        fctx.strokeStyle = p.col;
        fctx.lineWidth = p.size * (0.5 + 0.5 * a);
        fctx.lineCap = "round";
        fctx.beginPath(); fctx.moveTo(p.px, p.py); fctx.lineTo(p.x, p.y); fctx.stroke();
      }
      fctx.globalAlpha = 1;
    };

    const frame = (now) => {
      raf = 0;
      if (destroyed) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      state.t += dt;
      animateLights(dt);
      animateFireworks(dt, now / 1000 < celebrateUntil);
      if (visible) raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (!state || raf || !visible || reduce || destroyed) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const img = new Image();
    img.onload = () => {
      if (destroyed) return;
      const nw = img.naturalWidth, nh = img.naturalHeight, sc = nw / BASE_W;
      el.style.aspectRatio = `${nw} / ${nh}`;
      let src = img;
      try {
        src = keyImage(img, nw, nh, 34);
      } catch {
        el.classList.add("nm-fallback");
      }
      const lights = makeLights();
      lights.forEach((L) => {
        L.px = L.x * sc; L.py = L.y * sc;
        L.S = Math.ceil(4 * L.r * sc);
        L.x0 = Math.round(L.px - L.S / 2); L.y0 = Math.round(L.py - L.S / 2);
        L.dimCanvas = makeDim(src, L);
      });
      state = { nw, nh, sc, src, lights, t: 0, k: 1 };
      sizeCanvases();
      // Still frame for reduced motion, live animation otherwise.
      if (reduce) {
        animateLights(0.016);
      } else {
        start();
      }
    };
    img.onerror = () => console.error("NightMarketFooter: could not load artwork");
    img.src = streetscape;

    ro = new ResizeObserver(sizeCanvases);
    ro.observe(el);
    io = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible) start();
    });
    io.observe(el);

    // Copy button fires this: 5 seconds of mass fireworks.
    const onCelebrate = () => {
      celebrateUntil = performance.now() / 1000 + 5;
      start();
    };
    window.addEventListener("nm-celebrate", onCelebrate);

    return () => {
      destroyed = true;
      if (raf) cancelAnimationFrame(raf);
      ro?.disconnect();
      io?.disconnect();
      window.removeEventListener("nm-celebrate", onCelebrate);
      fw.remove();
      cv.remove();
    };
  }, []);

  return (
    <footer id="site-footer" className="nm-site-footer relative mt-10 w-full overflow-hidden bg-[#050b1f]" aria-hidden="true">
      <div className="nm-footer" ref={ref} />
    </footer>
  );
}
