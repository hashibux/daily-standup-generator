import { CalendarDays, Check } from "lucide-react";
import { cn } from "../lib/utils";
import packageJson from "../../package.json";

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
      hour: Number(fmt({ hour: "numeric", hourCycle: "h23" })),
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
      hour: now.getHours(),
    };
  }
}

export default function ReportHero() {
  const { day, month, year, weekdayShort, hour } = getDhakaParts();
  const todayIdx = WORKWEEK.indexOf(weekdayShort);
  // Past workdays (or the whole row on Fri/Sat, when the Sun–Thu week is over)
  // read as completed. Today stays "live" (spotlight + pulsing dot, no check)
  // until 10pm Dhaka time, then flips to completed like a past day.
  const isPast = (i) => todayIdx === -1 || i < todayIdx;
  const isToday = (i) => i === todayIdx;
  const todayDone = todayIdx !== -1 && hour >= 22;

  return (
    <section
      aria-label="Today's report"
      className="report-hero-surface overflow-hidden rounded-[24px] text-white"
    >
      {/* Card header row: icon tile + title */}
      <div className="flex items-center gap-2.5 border-b border-white/[0.06] px-5 py-3.5 sm:px-6">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.06] bg-white/[0.06]">
          <CalendarDays className="h-4 w-4 text-white/70" aria-hidden="true" />
        </span>
        <h2 className="text-[14px] font-semibold tracking-[-0.01em]">Today&rsquo;s report</h2>
        <span className="ml-1 hidden text-[13px] text-white/40 sm:inline">Dhaka &middot; Sun&ndash;Thu workweek</span>
        <span className="ml-auto shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium tabular-nums text-white/45">
          v{packageJson.version}
        </span>
      </div>

      <div className="p-5 sm:p-6 sm:pb-5">
      <div className="flex flex-col gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[28px] font-bold leading-none tracking-tight tabular-nums min-[400px]:text-[32px] sm:text-[44px]">
            {day} {month} {year}
          </p>
          <p className="mt-2.5 text-sm text-white/55">Log today&rsquo;s tasks below. The total updates live.</p>
        </div>
      </div>

      <ul className="mt-5 grid grid-cols-5 gap-2" aria-label="Workweek days">
        {WORKWEEK.map((d, i) => {
          const today = isToday(i);
          const liveToday = today && !todayDone;
          const done = (today && todayDone) || (!today && isPast(i));
          return (
            <li
              key={d}
              aria-current={today ? "date" : undefined}
              className={cn(
                "flex h-14 flex-col items-center justify-center gap-1 rounded-2xl border text-[11px] transition-colors sm:h-12 sm:flex-row sm:gap-2 sm:text-[15px]",
                liveToday
                  ? "border-primary/60 bg-primary/15 font-semibold text-white"
                  : done
                    ? "border-white/10 bg-white/[0.04] font-medium text-white/45"
                    : "border-white/10 bg-white/[0.04] font-medium text-white/60"
              )}
            >
              {liveToday ? (
                <span className="relative flex h-5 w-5 shrink-0 items-center justify-center" aria-hidden="true">
                  <span className="absolute inset-0 animate-ping rounded-full bg-primary/30 motion-reduce:animate-none" />
                  <span className="relative flex h-5 w-5 items-center justify-center rounded-full border-2 border-primary bg-primary/20">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  </span>
                </span>
              ) : done ? (
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/25">
                  <Check className="h-3.5 w-3.5 text-[#0a1e40]/70" strokeWidth={3.5} />
                </span>
              ) : (
                <span className="h-5 w-5 shrink-0 rounded-full border-2 border-white/25" aria-hidden="true" />
              )}
              <span className="max-w-full truncate text-center">
                {d}
                <span className="sr-only">
                  {liveToday ? ", today" : done ? (today ? ", today, completed" : ", completed") : ""}
                </span>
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
