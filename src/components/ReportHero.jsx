import { useEffect, useRef, useState } from "react";
import { CalendarDays, Check } from "lucide-react";
import { cn } from "../lib/utils";

// ── ReportHero: "Today's report" top card ───────────────────────────
// The header card: blue-glow gradient so it reads as the summary above
// the flat task cards, echoing the night-sky fireworks show.

const WORKWEEK = ["Sun", "Mon", "Tue", "Wed", "Thu"];

function getDhakaParts() {
  try {
    const fmt = (opts) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", ...opts }).format(new Date());
    return {
      day: fmt({ day: "2-digit" }),
      month: fmt({ month: "short" }),
      year: fmt({ year: "numeric" }),
      weekdayLong: new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dhaka", weekday: "long" }).format(new Date()),
      weekdayShort: new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dhaka", weekday: "short" }).format(new Date()),
    };
  } catch {
    const now = new Date();
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return {
      day: String(now.getDate()).padStart(2, "0"),
      month: months[now.getMonth()],
      year: String(now.getFullYear()),
      weekdayLong: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][now.getDay()],
      weekdayShort: days[now.getDay()],
    };
  }
}

function formatNumberClean(num) {
  return Number.isInteger(num) ? String(num) : String(Math.round(num * 100) / 100);
}

// Fluid display value: mid-flight numbers show one decimal, the
// settled value uses the clean format (so "11", never "11.0").
function formatFluid(num, target) {
  if (Math.abs(num - target) < 0.0005) return formatNumberClean(target);
  return String(Math.round(num * 10) / 10);
}

// Tween the displayed number toward the target (~550ms, ease-out).
// Reduced-motion users get the instant value instead.
function useAnimatedNumber(target) {
  const [display, setDisplay] = useState(target);
  const displayRef = useRef(target);
  const rafRef = useRef(0);

  useEffect(() => {
    displayRef.current = display;
  }, [display]);

  useEffect(() => {
    let reduced = false;
    try {
      reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
      /* ignore — animate anyway */
    }
    cancelAnimationFrame(rafRef.current);
    const from = displayRef.current;
    if (reduced || from === target) {
      setDisplay(target);
      return;
    }
    const start = performance.now();
    const duration = 550;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const val = from + (target - from) * eased;
      setDisplay(t >= 1 ? target : val);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target]);

  return display;
}

export default function ReportHero({ totalHours }) {
  const { day, month, year, weekdayLong, weekdayShort } = getDhakaParts();
  const animatedTotal = useAnimatedNumber(totalHours);
  const todayIdx = WORKWEEK.indexOf(weekdayShort);
  // Past workdays (or the whole row on Fri/Sat, when the Sun–Thu week is over)
  // read as completed; today gets the spotlight; the rest are upcoming.
  const isCompleted = (i) => todayIdx === -1 || i < todayIdx;
  const isToday = (i) => i === todayIdx;

  return (
    <section
      aria-label="Today's report"
      className="overflow-hidden rounded-[24px] bg-[#0a1e40] text-white"
    >
      {/* Card header row, dashboard style: icon tile + title + live day pill */}
      <div className="flex items-center gap-2.5 border-b border-white/[0.06] px-5 py-3.5 sm:px-6">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.06] bg-white/[0.06]">
          <CalendarDays className="h-4 w-4 text-white/70" aria-hidden="true" />
        </span>
        <h2 className="text-[14px] font-semibold tracking-[-0.01em]">Today&rsquo;s report</h2>
        <span className="ml-1 hidden text-[13px] text-white/40 sm:inline">Dhaka &middot; Sun&ndash;Thu workweek</span>
        <span className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-1 text-xs font-medium text-white/70">
          <span className="h-1.5 w-1.5 rounded-full bg-[#30d158]" aria-hidden="true" />
          {weekdayLong}
        </span>
      </div>

      <div className="p-5 sm:p-6 sm:pb-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch sm:gap-4">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[28px] font-bold leading-none tracking-tight tabular-nums min-[400px]:text-[32px] sm:text-[44px]">
            {day} {month} {year}
          </p>
          <p className="mt-2.5 text-sm text-white/55">Log today&rsquo;s tasks below. The total updates live.</p>
        </div>

        <div className="hidden w-px shrink-0 bg-white/10 sm:block" aria-hidden="true" />

        <div
          className="dot-grid relative flex w-full flex-row items-center justify-between overflow-hidden rounded-2xl bg-white/[0.06] px-5 py-2.5 sm:w-[124px] sm:flex-col sm:justify-center sm:gap-1 sm:px-2 sm:py-3"
          title={`${formatNumberClean(totalHours)}h of an 8h day`}
        >
          {/* Day-progress fill: green bar behind the number, full at 8h.
              Driven by the tweened value so bar and number sweep together. */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-0 bg-[#30d158]/25 transition-[width] duration-500 motion-reduce:transition-none"
            style={{ width: `${Math.min(100, (animatedTotal / 8) * 100)}%` }}
          />
          <span className="relative text-[32px] font-bold leading-none tabular-nums sm:text-5xl">
            {formatFluid(animatedTotal, totalHours)}
          </span>
          <span className="relative text-xs text-white/50 sm:text-sm">{totalHours === 1 ? "hour" : "hours"}</span>
        </div>
      </div>

      <ul className="mt-5 grid grid-cols-5 gap-2" aria-label="Workweek days">
        {WORKWEEK.map((d, i) => {
          const today = isToday(i);
          const done = !today && isCompleted(i);
          return (
            <li
              key={d}
              aria-current={today ? "date" : undefined}
              className={cn(
                "flex h-14 flex-col items-center justify-center gap-1 rounded-2xl border text-[11px] transition-colors sm:h-12 sm:flex-row sm:gap-2 sm:text-[15px]",
                today
                  ? "border-primary/60 bg-primary/15 font-semibold text-white"
                  : done
                    ? "border-white/10 bg-white/[0.04] font-medium text-white/45"
                    : "border-white/10 bg-white/[0.04] font-medium text-white/60"
              )}
            >
              {today || done ? (
                <span
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
                    today ? "bg-primary" : "bg-white/25"
                  )}
                >
                  <Check
                    className={cn("h-3.5 w-3.5", today ? "text-white" : "text-[#0a1e40]/70")}
                    strokeWidth={3.5}
                  />
                </span>
              ) : (
                <span className="h-5 w-5 shrink-0 rounded-full border-2 border-white/25" aria-hidden="true" />
              )}
              <span className="max-w-full truncate text-center">
                {d}
                <span className="sr-only">{today ? ", today" : done ? ", completed" : ""}</span>
              </span>
            </li>
          );
        })}
      </ul>
      </div>

      {/* Legend row, like the map footer in the reference */}
      <div className="flex items-center gap-4 border-t border-white/[0.06] px-5 py-3 text-xs text-white/45 sm:px-6">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
          Today
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-white/40" aria-hidden="true" />
          Done
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full border border-white/30" aria-hidden="true" />
          Upcoming
        </span>
      </div>
    </section>
  );
}
