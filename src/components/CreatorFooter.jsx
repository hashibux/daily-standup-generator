import { useEffect, useState } from "react";
import { Github, Linkedin, Mail } from "lucide-react";
import { cn } from "../lib/utils";

// ── Creator details ─────────────────────────────────────────────
// Fill in your URLs here. Tiles left blank stay visible but show a
// "coming soon" toast instead of opening a dead link.
const CREATOR = {
  name: "Hashib",
  tagline: "Designer · Dhaka",
  note: [
    "Hi, thanks for stopping by <3",
    "I built this to make end-of-day reports less painful.",
    "If it saved you five minutes,",
    "say hello — links below!",
  ],
  links: {
    email: "",
    linkedin: "",
    github: "https://github.com/hashibux",
    x: "",
  },
};

function dhakaDateString(now) {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Dhaka",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).formatToParts(now);
    const day = parts.find((p) => p.type === "day")?.value || "01";
    const month = parts.find((p) => p.type === "month")?.value || "01";
    const year = parts.find((p) => p.type === "year")?.value || "2026";
    return `${day}-${month}-${year}`;
  } catch {
    return "—";
  }
}

function dhakaTimeString(now) {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Dhaka",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
      .format(now)
      .toUpperCase();
  } catch {
    return "";
  }
}

function XIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.8}
      strokeLinecap="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 4l16 16" />
      <path d="M20 4L4 20" />
    </svg>
  );
}

const TILES = [
  { key: "email", label: "Email", Icon: Mail, tilt: "-4deg" },
  { key: "linkedin", label: "LinkedIn", Icon: Linkedin, tilt: "3deg" },
  { key: "github", label: "GitHub", Icon: Github, tilt: "-2deg" },
  { key: "x", label: "X", Icon: XIcon, tilt: "4deg" },
];

const tileClass =
  "flex h-16 w-16 items-center justify-center rounded-[24px] bg-white text-[#141416] shadow-[0_10px_28px_rgb(0_0_0/0.4)] transition-transform duration-200 hover:scale-105 hover:-rotate-2 active:scale-95 sm:h-20 sm:w-20";

export default function CreatorFooter({ notify }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  return (
    <footer className="mx-auto w-full max-w-5xl px-4 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-6">
      <div className="overflow-hidden rounded-[28px] bg-[#141416] px-5 pb-6 pt-5 text-white sm:px-8 sm:pt-6">
        {/* Meta row — layout nod to the reference */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/40">Last updated</p>
            <p className="mt-1 text-[13px] font-medium text-white/90">{dhakaDateString(now)}</p>
          </div>
          <div className="text-right">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/40">Currently</p>
            <p className="mt-1 text-[13px] font-medium text-white/90">Dhaka, {dhakaTimeString(now)}</p>
          </div>
        </div>

        {/* Note card */}
        <div className="mt-5 rotate-[-1.2deg] rounded-2xl border border-white/10 bg-white/[0.06] px-5 py-4 sm:px-7 sm:py-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/40">
            Note from {CREATOR.name}
          </p>
          <div className="mt-2">
            {CREATOR.note.map((line, i) => (
              <p
                key={i}
                className="border-b border-white/10 py-2.5 text-[17px] font-medium leading-snug tracking-tight last:border-b-0 sm:text-lg"
              >
                {line}
              </p>
            ))}
          </div>
        </div>

        {/* Social tiles, overlapping the card like stickers */}
        <div className="relative z-10 -mt-8 flex justify-center gap-2.5 px-2 sm:gap-4">
          {TILES.map(({ key, label, Icon, tilt }) => {
            const href = CREATOR.links[key];
            return (
              <span key={key} className="inline-block" style={{ transform: `rotate(${tilt})` }}>
                {href ? (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${CREATOR.name} on ${label}`}
                    title={`${CREATOR.name} on ${label}`}
                    className={tileClass}
                  >
                    <Icon className="h-7 w-7 sm:h-8 sm:w-8" />
                  </a>
                ) : (
                  <button
                    type="button"
                    aria-label={`${label} — coming soon`}
                    title={`${label} — coming soon`}
                    onClick={() => notify?.(`${label} link coming soon ✨`)}
                    className={cn(tileClass, "opacity-90")}
                  >
                    <Icon className="h-7 w-7 sm:h-8 sm:w-8" />
                  </button>
                )}
              </span>
            );
          })}
        </div>

        {/* Creator chip */}
        <div className="mt-5 flex justify-center sm:justify-end">
          <div className="flex items-center gap-2.5 rounded-2xl bg-white py-2 pl-2 pr-4 text-[#141416]">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#0071e3] to-[#25d366] text-[15px] font-bold text-white"
              aria-hidden="true"
            >
              {CREATOR.name.charAt(0).toUpperCase()}
            </span>
            <span>
              <span className="block text-sm font-semibold leading-tight">{CREATOR.name}</span>
              <span className="block text-xs text-black/55">{CREATOR.tagline}</span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
