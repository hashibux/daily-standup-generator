import { Calendar, Check, Clock } from "lucide-react";
import { cn } from "../lib/utils";

// ── ReportHero: "Today's report" top card ───────────────────────────
// Always-dark hero (matches the reference in both app themes):
// calendar tile + title, big Dhaka date, weekday pill, hours panel,
// Sun–Thu workweek chips with today highlighted, then the mood line
// and 8h progress bar.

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

export default function ReportHero({ totalHours, mood, dayProgress }) {
  const { day, month, year, weekdayLong, weekdayShort } = getDhakaParts();
  const todayIdx = WORKWEEK.indexOf(weekdayShort);

  return (
    <section
      aria-label="Today's report"
      className="rounded-[24px] bg-[#131318] p-5 text-white shadow-[0_1px_2px_rgb(0_0_0/0.2)] sm:p-6"
    >
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500">
          <Calendar className="h-5 w-5 text-white" />
        </span>
        <h2 className="text-lg font-semibold tracking-tight">Today&apos;s report</h2>
      </div>

      <div className="mt-4 flex items-stretch gap-4">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[34px] font-bold leading-none tracking-tight tabular-nums sm:text-[44px]">
            {day} {month} {year}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-2">
            <span className="rounded-full bg-violet-500 px-3.5 py-1.5 text-xs font-bold tracking-[0.16em]">
              {weekdayLong.toUpperCase()}
            </span>
            <span className="text-sm text-white/55">· Workweek: Sunday – Thursday</span>
          </div>
        </div>

        <div className="w-px shrink-0 bg-white/10" aria-hidden="true" />

        <div className="flex w-[104px] shrink-0 flex-col items-center justify-center gap-1 rounded-2xl bg-white/[0.06] px-2 py-3 sm:w-[124px]">
          <span className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-violet-400" aria-hidden="true" />
            <span className="text-[40px] font-bold leading-none tabular-nums sm:text-5xl">
              {formatNumberClean(totalHours)}
            </span>
          </span>
          <span className="text-sm text-white/50">{totalHours === 1 ? "hour" : "hours"}</span>
        </div>
      </div>

      <ul className="mt-5 grid grid-cols-5 gap-2" aria-label="Workweek days">
        {WORKWEEK.map((d, i) => {
          const selected = i === todayIdx;
          return (
            <li
              key={d}
              aria-current={selected ? "date" : undefined}
              className={cn(
                "flex h-12 items-center justify-center gap-1.5 rounded-2xl border text-sm transition-colors sm:gap-2 sm:text-[15px]",
                selected
                  ? "border-violet-400/80 bg-violet-500/15 font-semibold text-white shadow-[0_0_16px_rgb(139_92_246/0.35)]"
                  : "border-white/10 bg-white/[0.04] font-medium text-white/60"
              )}
            >
              {selected ? (
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-violet-400">
                  <Check className="h-3.5 w-3.5 text-[#131318]" strokeWidth={3.5} />
                </span>
              ) : (
                <span className="h-5 w-5 shrink-0 rounded-full border-2 border-white/25" aria-hidden="true" />
              )}
              <span className="truncate">{d}</span>
            </li>
          );
        })}
      </ul>

      <p className="mt-4 text-[13px] font-medium text-white/60" aria-live="polite">
        {mood}
      </p>
      <div className="mt-3">
        <div className="flex items-baseline justify-between gap-2">
          <span className="sr-only">Workday progress</span>
          <span className="text-xs tabular-nums text-white/50">
            {formatNumberClean(Math.min(totalHours, 8))}/8h
          </span>
        </div>
        <div
          className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10"
          role="progressbar"
          aria-valuenow={Math.round(dayProgress * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Workday progress toward 8 hours"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 transition-[width] duration-500 ease-out"
            style={{ width: `${dayProgress * 100}%` }}
          />
        </div>
      </div>
    </section>
  );
}
