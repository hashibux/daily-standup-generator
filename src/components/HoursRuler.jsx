import { useCallback, useEffect, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "../lib/utils";
import { Label } from "./ui/label";

// ── HoursRuler: center-needle ruler picker ──────────────────────────
// Range 0–12h in 30-min steps (25 stops). Drag the tick strip (mouse or
// touch), nudge with −/+ buttons, arrow keys, or the mouse wheel. The
// black pill on the fixed center needle always shows the live value.
// Values flow back as plain numeric strings ("4.5"), so the WhatsApp
// message format is untouched.
//
// Smoothness: during a drag the strip transform, value pill, ticks and
// ARIA are written straight to the DOM once per animation frame (rAF),
// never through React state. The parent is notified only when the
// snapped stop changes, so the page doesn't re-render per pointer event.

const MIN = 0;
const MAX = 12;
const STEP = 0.5;
const STOPS = Math.round((MAX - MIN) / STEP); // 24 gaps → 25 ticks
const STEP_PX = 30; // px per 0.5h step

function clampIndex(i) {
  return Math.min(STOPS, Math.max(0, i));
}

function valueToIndex(val) {
  if (val === "" || val === null || val === undefined) return 0;
  const num = Number(val);
  if (Number.isNaN(num) || !Number.isFinite(num)) return 0;
  return clampIndex(Math.round(((Math.min(MAX, Math.max(MIN, num)) - MIN) / STEP)));
}

function indexToValue(i) {
  return MIN + clampIndex(Math.round(i)) * STEP;
}

function formatHours(num) {
  const clean = Number.isInteger(num) ? String(num) : String(Math.round(num * 100) / 100);
  return `${clean}h`;
}

function prefersReducedMotion() {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

export default function HoursRuler({ id, value, onChange }) {
  const [pos, setPos] = useState(() => valueToIndex(value));
  const [dragging, setDragging] = useState(false);

  const posRef = useRef(pos);
  const dragRef = useRef(null);
  const rafRef = useRef(0);
  const inertiaRef = useRef(0);
  const snapTimerRef = useRef(0);
  const stripRef = useRef(null);
  const pillRef = useRef(null);
  const badgeRef = useRef(null);
  const sliderRef = useRef(null);
  const tickRefs = useRef([]);

  // Imperative paint of the whole ruler for a fractional position.
  const applyVisual = useCallback((p) => {
    const strip = stripRef.current;
    if (strip) strip.style.transform = `translate3d(${-p * STEP_PX}px,0,0)`;
    const rounded = clampIndex(Math.round(p));
    const val = indexToValue(rounded);
    const label = formatHours(val);
    if (pillRef.current && pillRef.current.textContent !== label) pillRef.current.textContent = label;
    const badge = `${label} / 12h`;
    if (badgeRef.current && badgeRef.current.textContent !== badge) badgeRef.current.textContent = badge;
    const slider = sliderRef.current;
    if (slider) {
      slider.setAttribute("aria-valuenow", String(val));
      slider.setAttribute("aria-valuetext", `${label} out of 12 hours`);
    }
    tickRefs.current.forEach((el, i) => {
      if (!el) return;
      const near = Math.max(0, 1 - Math.abs(i - p) / 5);
      el.style.transform = `scaleY(${(1 + near * 0.45).toFixed(3)})`;
      el.classList.toggle("tick-active", i === rounded);
    });
  }, []);

  // Coalesce pointer updates: at most one DOM paint per frame.
  const schedule = useCallback(
    (p) => {
      posRef.current = p;
      if (rafRef.current) return;
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = 0;
        applyVisual(posRef.current);
      });
    },
    [applyVisual]
  );

  const commit = useCallback(
    (index) => {
      onChange?.(String(indexToValue(index)));
    },
    [onChange]
  );

  // Snap to a stop with the spring transition, then settle state.
  const snapTo = useCallback(
    (index, animate = true) => {
      cancelAnimationFrame(inertiaRef.current);
      inertiaRef.current = 0;
      const idx = clampIndex(index);
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      const strip = stripRef.current;
      if (strip) {
        if (animate && !prefersReducedMotion()) {
          strip.classList.add("snap-anim");
          clearTimeout(snapTimerRef.current);
          snapTimerRef.current = window.setTimeout(() => strip.classList.remove("snap-anim"), 300);
        } else {
          strip.classList.remove("snap-anim");
        }
      }
      posRef.current = idx;
      applyVisual(idx);
      setPos(idx);
      commit(idx);
    },
    [applyVisual, commit]
  );

  // Sync from outside (reset, restored value) unless mid-drag or gliding.
  useEffect(() => {
    if (dragRef.current || inertiaRef.current) return;
    const idx = valueToIndex(value);
    posRef.current = idx;
    setPos(idx);
    applyVisual(idx);
  }, [value, applyVisual]);

  // Re-assert imperative styles after any React re-render (React never
  // owns the transform, tick scale or pill text, but it can rewrite
  // classes), so the ruler always reflects the live position.
  useEffect(() => {
    applyVisual(posRef.current);
  });

  useEffect(() => () => {
    cancelAnimationFrame(rafRef.current);
    cancelAnimationFrame(inertiaRef.current);
    clearTimeout(snapTimerRef.current);
  }, []);

  // Fling glide: after a swipe the strip keeps moving with an exponential
  // decay and settles on a stop about a second later, instead of stopping
  // dead at the release point.
  const startInertia = useCallback(
    (base, v0) => {
      const tau = 220; // ms decay constant
      const duration = 1000; // glide length before the final settle
      const t0 = performance.now();
      let lastIdx = Math.round(base);
      const step = (now) => {
        const t = now - t0;
        const p = clampIndex(base + v0 * tau * (1 - Math.exp(-t / tau)));
        schedule(p);
        const idx = Math.round(p);
        if (idx !== lastIdx) {
          lastIdx = idx;
          commit(idx);
        }
        if (t < duration) {
          inertiaRef.current = requestAnimationFrame(step);
        } else {
          inertiaRef.current = 0;
          snapTo(Math.round(posRef.current));
        }
      };
      inertiaRef.current = requestAnimationFrame(step);
    },
    [schedule, commit, snapTo]
  );

  const onPointerDown = useCallback(
    (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      cancelAnimationFrame(inertiaRef.current);
      inertiaRef.current = 0;
      const tapped = e.target?.dataset?.tick;
      const drag = {
        startX: e.clientX,
        startIndex: posRef.current,
        lastRaw: posRef.current,
        lastCommitted: Math.round(posRef.current),
        moved: false,
        tappedIndex: tapped !== undefined && tapped !== "" ? Number(tapped) : null,
        samples: [],
      };
      dragRef.current = drag;
      stripRef.current?.classList.remove("snap-anim");
      setDragging(true);

      function finish() {
        if (!dragRef.current) return;
        dragRef.current = null;
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", cancel);
        setDragging(false);
        if (!drag.moved && drag.tappedIndex !== null) {
          snapTo(drag.tappedIndex);
          return;
        }
        // Fling velocity from the last few move samples (index per ms).
        const now = performance.now();
        const recent = drag.samples.filter((s) => now - s.t < 120);
        let fling = 0;
        if (recent.length >= 2) {
          const a = recent[0];
          const b = recent[recent.length - 1];
          const dt = b.t - a.t;
          if (dt > 0) fling = -((b.x - a.x) / dt) / STEP_PX;
        }
        fling = Math.max(-0.045, Math.min(0.045, fling));
        if (Math.abs(fling) > 0.004) startInertia(drag.lastRaw, fling);
        else snapTo(Math.round(drag.lastRaw));
      }
      function move(ev) {
        const d = dragRef.current;
        if (!d) return;
        const raw = clampIndex(d.startIndex - (ev.clientX - d.startX) / STEP_PX);
        d.lastRaw = raw;
        d.samples.push({ x: ev.clientX, t: performance.now() });
        if (d.samples.length > 6) d.samples.shift();
        if (Math.abs(ev.clientX - d.startX) > 4) d.moved = true;
        schedule(raw);
        const idx = Math.round(raw);
        if (idx !== d.lastCommitted) {
          d.lastCommitted = idx;
          commit(idx);
        }
      }
      function up() {
        finish();
      }
      function cancel() {
        finish();
      }
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", cancel);
      if (e.pointerType !== "mouse") e.preventDefault();
    },
    [schedule, commit, snapTo, startInertia]
  );

  const nudge = useCallback(
    (dir) => snapTo(Math.round(posRef.current) + dir),
    [snapTo]
  );

  const onKeyDown = useCallback(
    (e) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
        e.preventDefault();
        nudge(-1);
      } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
        e.preventDefault();
        nudge(1);
      } else if (e.key === "Home") {
        e.preventDefault();
        snapTo(0);
      } else if (e.key === "End") {
        e.preventDefault();
        snapTo(STOPS);
      }
    },
    [nudge, snapTo]
  );

  // Horizontal-wheel support; vertical scroll still scrolls the page.
  useEffect(() => {
    const el = sliderRef.current;
    if (!el) return;
    const onWheel = (e) => {
      const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (!horizontal && !e.shiftKey) return;
      e.preventDefault();
      const delta = (horizontal ? e.deltaX : e.deltaY) / STEP_PX;
      snapTo(Math.round(posRef.current) + Math.round(delta));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [snapTo]);

  const snapped = Math.round(pos);
  const display = indexToValue(snapped);
  const ticks = Array.from({ length: STOPS + 1 }, (_, i) => i);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id} className="text-[13px] text-muted-foreground">
          Hours
        </Label>
        <span
          ref={badgeRef}
          className="rounded-full bg-black/[0.04] px-2.5 py-1 text-xs font-semibold tabular-nums text-foreground dark:bg-white/[0.08]"
          aria-hidden="true"
        >
          {`${formatHours(display)} / 12h`}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => nudge(-1)}
          disabled={snapped <= 0}
          aria-label="Decrease hours by 30 minutes"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black/[0.04] text-foreground transition-[background-color,color,transform] hover:bg-black/[0.07] active:scale-90 disabled:opacity-30 dark:bg-white/[0.08] dark:hover:bg-white/[0.12]"
        >
          <Minus className="h-4 w-4" />
        </button>

        {/* Ruler track */}
        <div
          ref={sliderRef}
          id={id}
          role="slider"
          tabIndex={0}
          aria-label="Hours for this project"
          aria-valuemin={MIN}
          aria-valuemax={MAX}
          aria-valuenow={display}
          aria-valuetext={`${formatHours(display)} out of 12 hours`}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          className={cn(
            "relative h-[118px] min-w-0 flex-1 touch-pan-y overflow-hidden rounded-2xl bg-black/[0.04] outline-none select-none focus-visible:ring-2 focus-visible:ring-ring/30 dark:bg-white/[0.08]",
            dragging ? "cursor-grabbing" : "cursor-grab"
          )}
          style={{
            WebkitMaskImage: "linear-gradient(to right, transparent, black 12%, black 88%, transparent)", // taste-skill-ignore: edge fade is a functional scroll cue
            maskImage: "linear-gradient(to right, transparent, black 12%, black 88%, transparent)", // taste-skill-ignore: edge fade is a functional scroll cue
          }}
        >
          {/* Tick strip — slides under the fixed needle */}
          <div
            ref={stripRef}
            className="absolute inset-y-0 left-0 flex items-center will-change-transform"
            style={{ paddingInline: `calc(50% - ${STEP_PX / 2}px)` }}
          >
            {ticks.map((i) => {
              const major = i % 2 === 0;
              return (
                <div
                  key={i}
                  data-tick={i}
                  className="flex shrink-0 items-center justify-center"
                  style={{ width: STEP_PX, height: "100%" }}
                >
                  <span
                    ref={(el) => {
                      tickRefs.current[i] = el;
                    }}
                    data-tick={i}
                    className={cn(
                      "w-[3px] rounded-full transition-colors",
                      major ? "bg-black/30 dark:bg-white/30" : "bg-black/15 dark:bg-white/15"
                    )}
                    style={{ height: major ? 40 : 26 }}
                  />
                </div>
              );
            })}
          </div>

          {/* Fixed center needle + value pill */}
          <div className="pointer-events-none absolute inset-0 flex justify-center">
            <div className="flex flex-col items-center pt-1.5">
              <span className="flex h-9 min-w-[52px] items-center justify-center rounded-full bg-foreground px-3 shadow-md">
                <span ref={pillRef} className="text-[15px] font-semibold tabular-nums text-background">
                  {formatHours(display)}
                </span>
              </span>
              <span className="mt-0 w-[3px] flex-1 rounded-full bg-foreground/90" />
            </div>
          </div>

          {/* End labels */}
          <span className="pointer-events-none absolute bottom-1 left-2.5 text-[10px] font-medium tabular-nums text-muted-foreground">
            0h
          </span>
          <span className="pointer-events-none absolute right-2.5 bottom-1 text-[10px] font-medium tabular-nums text-muted-foreground">
            12h
          </span>
        </div>

        <button
          type="button"
          onClick={() => nudge(1)}
          disabled={snapped >= STOPS}
          aria-label="Increase hours by 30 minutes"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black/[0.04] text-foreground transition-[background-color,color,transform] hover:bg-black/[0.07] active:scale-90 disabled:opacity-30 dark:bg-white/[0.08] dark:hover:bg-white/[0.12]"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
      <p className="text-xs text-muted-foreground">Drag the strip · 30-min steps · 0–12h</p>
    </div>
  );
}
