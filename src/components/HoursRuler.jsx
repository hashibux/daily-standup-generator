import { useCallback, useEffect, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "../lib/utils";
import { Label } from "./ui/label";

// ── HoursStepper: simple hours input (test layout) ──────────────────
// No dragging: a −/+ stepper around a type-in value, plus preset chips
// for common durations. Range 0–12h in 30-min steps. Values flow back
// as plain numeric strings ("4.5"), so the WhatsApp message format and
// the parent API (id / value / onChange) are unchanged.

const MIN = 0;
const MAX = 12;
const STEP = 0.5;
const PRESETS = [0.5, 1, 1.5, 2, 3, 4, 6, 8];

function clampHours(v) {
  return Math.min(MAX, Math.max(MIN, Math.round(v / STEP) * STEP));
}

function displayHours(value) {
  if (value === "" || value === null || value === undefined) return 0;
  const num = Number(value);
  return Number.isFinite(num) ? clampHours(num) : 0;
}

function formatHours(num) {
  const clean = Number.isInteger(num) ? String(num) : String(Math.round(num * 100) / 100);
  return `${clean}h`;
}

export default function HoursRuler({ id, value, onChange }) {
  const display = displayHours(value);
  const [text, setText] = useState(() => String(displayHours(value)));
  const [editing, setEditing] = useState(false);
  const inputRef = useRef(null);

  // Keep the input in sync with the prop (presets, steppers, reset)
  // unless the user is typing in it.
  useEffect(() => {
    if (!editing) setText(String(display));
  }, [display, editing]);

  const commit = useCallback(
    (raw) => {
      const v = Number(raw);
      if (raw === "" || raw === null || raw === undefined || !Number.isFinite(v)) {
        setText(String(displayHours(value)));
        return;
      }
      const next = clampHours(v);
      onChange?.(String(next));
      setText(String(next));
    },
    [onChange, value]
  );

  const stepBy = useCallback(
    (dir) => {
      const next = clampHours(display + dir * STEP);
      onChange?.(String(next));
      setText(String(next));
    },
    [display, onChange]
  );

  const pickPreset = useCallback(
    (preset) => {
      onChange?.(String(preset));
      setText(String(preset));
    },
    [onChange]
  );

  const onInputKeyDown = (e) => {
    if (e.key === "ArrowUp" || e.key === "ArrowRight") {
      e.preventDefault();
      stepBy(1);
    } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
      e.preventDefault();
      stepBy(-1);
    } else if (e.key === "Enter") {
      commit(inputRef.current?.value);
      e.currentTarget.blur();
    } else if (e.key === "Escape") {
      const current = String(displayHours(value));
      if (inputRef.current) inputRef.current.value = current;
      setText(current);
      e.currentTarget.blur();
    }
  };

  const stepButton =
    "flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-black/[0.04] text-foreground transition-[background-color,color,transform] hover:bg-black/[0.07] active:scale-90 disabled:opacity-30 dark:bg-white/[0.08] dark:hover:bg-white/[0.12]";

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id} className="text-[13px] text-muted-foreground">
          Working Hours
        </Label>
        <span
          className="rounded-full bg-black/[0.04] px-2.5 py-1 text-xs font-semibold tabular-nums text-foreground dark:bg-white/[0.08]"
          aria-hidden="true"
        >
          {`${formatHours(display)} / 12h`}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => stepBy(-1)}
          disabled={display <= MIN}
          aria-label="Decrease hours by 30 minutes"
          className={stepButton}
        >
          <Minus className="h-4 w-4" />
        </button>

        <div className="relative h-12 flex-1 rounded-2xl bg-black/[0.04] transition-shadow focus-within:ring-2 focus-within:ring-ring/40 dark:bg-white/[0.08]">
          <input
            ref={inputRef}
            id={id}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            spellCheck={false}
            aria-label="Working hours worked"
            placeholder="0"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onFocus={(e) => {
              setEditing(true);
              e.target.select();
            }}
            onBlur={() => {
              commit(inputRef.current?.value);
              setEditing(false);
            }}
            onKeyDown={onInputKeyDown}
            className="h-full w-full bg-transparent pr-7 pl-3 text-center text-[17px] font-semibold tabular-nums text-foreground caret-primary outline-none placeholder:text-white/25"
          />
          <span
            className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[15px] font-medium text-muted-foreground"
            aria-hidden="true"
          >
            h
          </span>
        </div>

        <button
          type="button"
          onClick={() => stepBy(1)}
          disabled={display >= MAX}
          aria-label="Increase hours by 30 minutes"
          className={stepButton}
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      <div className="flex flex-wrap justify-center gap-1.5" role="group" aria-label="Hour presets">
        {PRESETS.map((preset) => {
          const active = display === preset;
          return (
            <button
              key={preset}
              type="button"
              aria-pressed={active}
              onClick={() => pickPreset(preset)}
              className={cn(
                "min-h-[32px] cursor-pointer rounded-full px-3.5 py-1.5 text-[13px] font-medium tabular-nums whitespace-nowrap transition-colors active:scale-95",
                active
                  ? "bg-primary text-primary-foreground"
                  : "bg-white/[0.07] text-foreground hover:bg-white/[0.12]"
              )}
            >
              {formatHours(preset)}
            </button>
          );
        })}
      </div>

      <p className="text-center text-xs text-muted-foreground">Type a value or pick a preset · 0–12h in 30-min steps</p>
    </div>
  );
}
