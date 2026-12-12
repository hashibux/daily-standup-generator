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

export default function HoursRuler({ id, value, onChange }) {
  const trackRef = useRef(null);
  const dragRef = useRef(null);
  const [pos, setPos] = useState(() => valueToIndex(value));
  const [dragging, setDragging] = useState(false);
  const [snapping, setSnapping] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    try {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      setReducedMotion(mq.matches);
      const fn = (e) => setReducedMotion(e.matches);
      mq.addEventListener?.("change", fn);
      return () => mq.removeEventListener?.("change", fn);
    } catch {
      return;
    }
  }, []);

  // Keep in sync when the value changes from outside (reset, etc.).
  useEffect(() => {
    if (!dragRef.current) setPos(valueToIndex(value));
  }, [value]);

  const commit = useCallback(
    (index) => {
      onChange?.(String(indexToValue(index)));
    },
    [onChange]
  );

  const setFromPointer = useCallback(
    (clientX) => {
      const drag = dragRef.current;
      if (!drag) return;
      const raw = drag.startIndex - (clientX - drag.startX) / STEP_PX;
      const clamped = clampIndex(raw);
      setPos(clamped);
      commit(clamped);
    },
    [commit]
  );

  const endDrag = useCallback(
    (clientX) => {
      const drag = dragRef.current;
      if (!drag) return;
      dragRef.current = null;
      setDragging(false);
      const moved = clientX !== null ? Math.abs(clientX - drag.startX) : 999;
      let finalIndex;
      if (moved < 5 && drag.tappedIndex !== null && drag.tappedIndex !== undefined) {
        finalIndex = clampIndex(drag.tappedIndex);
      } else {
        finalIndex = clampIndex(Math.round(drag.lastRaw ?? drag.startIndex));
      }
      // Spring back onto the snapped stop.
      setSnapping(true);
      setPos(finalIndex);
      commit(finalIndex);
      window.setTimeout(() => setSnapping(false), 260);
    },
    [commit]
  );

  // Track the latest raw position for snap-on-release.
  const onPointerMove = useCallback(
    (e) => {
      const drag = dragRef.current;
      if (!drag) return;
      const raw = drag.startIndex - (e.clientX - drag.startX) / STEP_PX;
      drag.lastRaw = clampIndex(raw);
      setFromPointer(e.clientX);
    },
    [setFromPointer]
  );

  useEffect(() => {
    if (!dragging) return;
    const move = (e) => onPointerMove(e);
    const up = (e) => endDrag(e.clientX);
    const cancel = () => endDrag(null);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
    };
  }, [dragging, onPointerMove, endDrag]);

  // Horizontal-wheel support; vertical scroll still scrolls the page.
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const onWheel = (e) => {
      const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (!horizontal && !e.shiftKey) return;
      e.preventDefault();
      const delta = (horizontal ? e.deltaX : e.deltaY) / STEP_PX;
      const next = clampIndex(Math.round(pos + delta * 0.5));
      setSnapping(true);
      setPos(next);
      commit(next);
      window.setTimeout(() => setSnapping(false), 260);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [pos, commit]);

  const nudge = useCallback(
    (dir) => {
      const next = clampIndex(Math.round(pos) + dir);
      setSnapping(true);
      setPos(next);
      commit(next);
      window.setTimeout(() => setSnapping(false), 260);
    },
    [pos, commit]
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
        setSnapping(true);
        setPos(0);
        commit(0);
        window.setTimeout(() => setSnapping(false), 260);
      } else if (e.key === "End") {
        e.preventDefault();
        setSnapping(true);
        setPos(STOPS);
        commit(STOPS);
        window.setTimeout(() => setSnapping(false), 260);
      }
    },
    [nudge, commit]
  );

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
          className="rounded-full bg-black/[0.04] px-2.5 py-1 text-xs font-semibold tabular-nums text-foreground dark:bg-white/[0.08]"
          aria-hidden="true"
        >
          {formatHours(display)} / 12h
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => nudge(-1)}
          disabled={snapped <= 0}
          aria-label="Decrease hours by 30 minutes"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black/[0.04] text-foreground transition-all hover:bg-black/[0.07] active:scale-90 disabled:opacity-30 dark:bg-white/[0.08] dark:hover:bg-white/[0.12]"
        >
          <Minus className="h-4 w-4" />
        </button>

        {/* Ruler track */}
        <div
          ref={trackRef}
          id={id}
          role="slider"
          tabIndex={0}
          aria-label="Hours for this project"
          aria-valuemin={MIN}
          aria-valuemax={MAX}
          aria-valuenow={display}
          aria-valuetext={`${formatHours(display)} out of 12 hours`}
          onKeyDown={onKeyDown}
          onPointerDown={(e) => {
            // Only the primary button / touch contact starts a drag.
            if (e.pointerType === "mouse" && e.button !== 0) return;
            const tapped = e.target?.dataset?.tick;
            dragRef.current = {
              startX: e.clientX,
              startIndex: pos,
              lastRaw: pos,
              tappedIndex: tapped !== undefined && tapped !== "" ? Number(tapped) : null,
            };
            setSnapping(false);
            setDragging(true);
          }}
          className={cn(
            "relative h-[118px] min-w-0 flex-1 touch-pan-y overflow-hidden rounded-2xl bg-black/[0.04] outline-none select-none focus-visible:ring-2 focus-visible:ring-ring/30 dark:bg-white/[0.08]",
            dragging ? "cursor-grabbing" : "cursor-grab"
          )}
          style={{
            WebkitMaskImage: "linear-gradient(to right, transparent, black 12%, black 88%, transparent)",
            maskImage: "linear-gradient(to right, transparent, black 12%, black 88%, transparent)",
          }}
        >
          {/* Tick strip — slides under the fixed needle */}
          <div
            className="absolute inset-y-0 left-0 flex items-center"
            style={{
              paddingInline: `calc(50% - ${STEP_PX / 2}px)`,
              transform: `translateX(${-pos * STEP_PX}px)`,
              transition:
                snapping && !dragging && !reducedMotion
                  ? "transform 0.24s cubic-bezier(0.34, 1.4, 0.64, 1)"
                  : "none",
            }}
          >
            {ticks.map((i) => {
              const major = i % 2 === 0;
              const dist = Math.abs(i - pos);
              const near = Math.max(0, 1 - dist / 5);
              const active = i === snapped;
              return (
                <div
                  key={i}
                  data-tick={i}
                  className="flex shrink-0 items-center justify-center"
                  style={{ width: STEP_PX, height: "100%" }}
                >
                  <span
                    data-tick={i}
                    className={cn(
                      "w-[3px] rounded-full transition-colors",
                      active
                        ? "bg-foreground"
                        : major
                          ? "bg-black/30 dark:bg-white/30"
                          : "bg-black/15 dark:bg-white/15"
                    )}
                    style={{
                      height: major ? 40 : 26,
                      transform: `scaleY(${(1 + near * 0.45).toFixed(3)})`,
                      transformOrigin: "center",
                    }}
                  />
                </div>
              );
            })}
          </div>

          {/* Fixed center needle + value pill */}
          <div className="pointer-events-none absolute inset-0 flex justify-center">
            <div className="flex flex-col items-center pt-1.5">
              <span className="flex h-9 min-w-[52px] items-center justify-center rounded-full bg-foreground px-3 text-[15px] font-semibold tabular-nums text-background shadow-md">
                {formatHours(display)}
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
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black/[0.04] text-foreground transition-all hover:bg-black/[0.07] active:scale-90 disabled:opacity-30 dark:bg-white/[0.08] dark:hover:bg-white/[0.12]"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
      <p className="text-xs text-muted-foreground">Drag the strip · 30-min steps · 0–12h</p>
    </div>
  );
}
