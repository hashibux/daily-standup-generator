import { useEffect, useState } from "react";
import { ArrowUpRight, Plus } from "lucide-react";
import creatorPhoto from "../assets/creator.png";
import { cn } from "../lib/utils";

// ── Footer v2 — photo-card style ──────────────────────────────────
// V1 (dark band: CreatorFooter.jsx) is preserved in the repo and tagged
// `footer-v1-dark-band`. To roll back: point App.jsx back at
// CreatorFooter instead of CreatorFooterV2.
// Fill in your URLs below. Empty strings show a "coming soon" toast.
const CREATOR = {
  name: "Hashib",
  handle: "@hashibux",
  role: "Designer · Dhaka",
  intro: ["I am Hashib, a designer in Dhaka", "building tidy little tools so", "tired teams can log off on time."],
  links: {
    resume: "",
    about: "https://github.com/hashibux",
    connect: "",
  },
};

// Tiny floating doodles, pure SVG-CSS (nod to cursor/pencil chips in the ref)
function Doodles() {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      {/* mini browser window */}
      <span className="animate-doodle-float absolute -top-3 right-2 hidden rounded-lg border border-black/10 bg-white px-2 py-1.5 shadow-md sm:block dark:border-white/15 dark:bg-white">
        <span className="flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-[#ff5f57]" />
          <span className="h-1.5 w-1.5 rounded-full bg-[#febc2e]" />
          <span className="ml-1 h-1 w-8 rounded-full bg-[#0071e3]/70" />
        </span>
        <span className="mt-1.5 flex gap-1">
          <span className="h-4 w-6 rounded bg-black/[0.06]" />
          <span className="h-4 w-10 rounded bg-black" />
        </span>
      </span>
      {/* cursor chip */}
      <span className="animate-doodle-float-late absolute bottom-16 right-6 hidden h-8 w-8 items-center justify-center rounded-xl border border-black/10 bg-white shadow-md sm:flex dark:border-white/15">
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-[#0071e3]" aria-hidden="true">
          <path d="M6 3l14 7-6.5 1.5L10 18 6 3z" />
        </svg>
      </span>
    </div>
  );
}

export default function CreatorFooterV2({ notify }) {
  const [photoOk, setPhotoOk] = useState(true);

  // Keep the card lively on mount only; no loops (battery + calm).
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const openOrSoon = (key, label) => {
    const href = CREATOR.links[key];
    if (href) {
      window.open(href, "_blank", "noopener,noreferrer");
    } else {
      notify?.(`${label} coming soon ✨`);
    }
  };

  return (
    <footer className="mx-auto w-full max-w-5xl px-4 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-2 sm:px-6">
      <div className="relative overflow-hidden rounded-[28px] border border-black/[0.06] bg-card px-5 py-8 shadow-[0_1px_2px_rgb(0_0_0/0.04)] sm:px-10 sm:py-12 dark:border-white/10">
        <div className="relative grid grid-cols-1 items-center gap-8 sm:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] sm:gap-10">
          {/* Photo card */}
          <div className="mx-auto w-full max-w-[280px] sm:max-w-[320px]">
            <div
              className={cn(
                "rotate-[-4deg] rounded-[26px] bg-white p-3 pb-4 shadow-[0_20px_60px_rgb(0_0_0/0.18)] transition-all duration-500 ease-out",
                mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
              )}
            >
              <div className="relative overflow-hidden rounded-[18px] bg-[#1d1d1f]">
                {photoOk ? (
                  <img
                    src={creatorPhoto}
                    alt={`${CREATOR.name}, ${CREATOR.role}`}
                    className="aspect-[4/5] w-full object-cover"
                    loading="lazy"
                    onError={() => setPhotoOk(false)}
                  />
                ) : (
                  <div className="flex aspect-[4/5] w-full items-center justify-center bg-gradient-to-br from-[#0071e3] to-[#25d366] text-6xl font-bold text-white">
                    {CREATOR.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <p className="absolute left-4 top-3.5 text-[17px] font-semibold tracking-tight text-white drop-shadow-md">
                  {CREATOR.name}
                </p>
              </div>
              <div className="flex items-center gap-2.5 px-1.5 pt-3">
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0071e3] to-[#25d366] text-[13px] font-bold text-white"
                  aria-hidden="true"
                >
                  {CREATOR.name.charAt(0).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate text-[13px] font-semibold text-[#1d1d1f]">
                    {CREATOR.handle}
                  </span>
                  <span className="block text-xs text-black/50">LinkedIn</span>
                </span>
                <button
                  type="button"
                  onClick={() => openOrSoon("connect", "Connect link")}
                  className="inline-flex h-10 shrink-0 items-center gap-1 rounded-full bg-[#1d1d1f] px-4 text-[13px] font-semibold text-white transition-transform hover:scale-105 active:scale-95"
                >
                  <Plus className="h-4 w-4" />
                  Connect
                </button>
              </div>
            </div>
          </div>

          {/* Intro + actions */}
          <div className="relative text-center sm:text-left">
            <Doodles />
            <p className="text-balance text-[22px] font-medium leading-[1.35] tracking-tight text-foreground sm:text-[28px]">
              {CREATOR.intro[0]}
              <br />
              {CREATOR.intro[1]}
              <br />
              {CREATOR.intro[2]}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 sm:justify-start">
              <button
                type="button"
                onClick={() => openOrSoon("resume", "Resume")}
                className="inline-flex h-11 items-center gap-1.5 rounded-full border border-input bg-background px-5 text-[15px] font-medium text-foreground transition-colors hover:bg-accent active:scale-95"
              >
                Resume
                <ArrowUpRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => openOrSoon("about", "About")}
                className="inline-flex h-11 items-center rounded-full bg-foreground px-5 text-[15px] font-semibold text-background transition-transform hover:scale-[1.03] active:scale-95"
              >
                About Me
              </button>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">{CREATOR.role}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
