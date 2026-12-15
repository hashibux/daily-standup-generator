import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Plus,
  Trash2,
  Copy,
  Check,
  MessageCircle,
  Link2,
  Flag,
  Timer,
  CornerUpRight,
  StickyNote,
  Volume2,
  VolumeX,
  ListTodo,
} from "lucide-react";
import { cn } from "./lib/utils";
import { Button } from "./components/ui/button";
import { Card, CardContent } from "./components/ui/card";
import { Input } from "./components/ui/input";
import { Label } from "./components/ui/label";
import { ConfettiButton } from "./components/ui/xevrion-confetti-button";
// Footer: animated night-market streetscape (fireworks + flickering
// lights). Earlier footers are preserved in the repo (FooterSkyline
// static image, CreatorFooterV2 photo card, CreatorFooter dark band,
// and tag `footer-v1-dark-band`) — swap the import below to restore one.
import NightMarketFooter from "./components/NightMarketFooter";
import HoursRuler from "./components/HoursRuler";
import ReportHero from "./components/ReportHero";
import { ensureUnlock, isMuted, setMuted, preloadSfx } from "./lib/fireworks-sound";

const STATUS_PRESETS = [
  // "None" clears the status entirely — meeting-type tasks have no status,
  // and buildMessage omits empty statuses from the report.
  { label: "No status", short: "None", value: "", tone: "none" },
  { label: "🟢 Ready", short: "Ready", value: "🟢 Ready", tone: "ready" }, // taste-skill-ignore: status emoji is message content, flows into WhatsApp output
  { label: "🟡 In Progress", short: "Progress", value: "🟡 In Progress", tone: "progress" }, // taste-skill-ignore: status emoji is message content, flows into WhatsApp output
  { label: "🔴 Blocked / Needs Review", short: "Blocked", value: "🔴 Blocked or Needs Review", tone: "blocked" }, // taste-skill-ignore: status emoji is message content, flows into WhatsApp output
];

// Status hues are data, not decoration: the preset dot, segmented pill
// and bookmark borrow the hue of the task's current status
// (green/amber/red). The number badge stays neutral and static.
const STATUS_TONES = {
  ready: { text: "#30d158" },
  progress: { text: "#ff9f0a" },
  blocked: { text: "#ff453a" },
};

function statusTone(status) {
  const s = (status || "").toLowerCase();
  if (/blocked|needs review/.test(s)) return STATUS_TONES.blocked;
  if (/ready/.test(s)) return STATUS_TONES.ready;
  if (/progress/.test(s)) return STATUS_TONES.progress;
  return null;
}

const CELEBRATION_TOASTS = [
  "Copied — now go touch grass",
  "Report sent. Brain officially logged off",
  "Pixels pushed. You did good",
  "Done for today — rest those eyes",
];

function prefersReducedMotion() {
  try {
    return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

// Copy is the cue for the footer fireworks, so bring the footer into
// view when they fire. Snapping is suspended during the long smooth
// scroll (task-card snap points would otherwise fight it) and restored
// as soon as it lands.
function scrollToFooter() {
  const footer = document.getElementById("site-footer");
  if (!footer) return;
  const root = document.documentElement;
  const reduce = prefersReducedMotion();
  root.style.scrollSnapType = "none";

  // Restoring snap on a fixed timer yanked the page back up after landing
  // at the bottom (proximity-snap grabbed the last task card). Instead,
  // wait for scrolling to settle, pin to the exact bottom, then restore —
  // the footer has its own snap point (index.css), so restoring snap
  // while parked at the bottom is a no-op rather than a jump.
  let settleTimer = 0;
  const restore = () => {
    window.clearTimeout(settleTimer);
    window.clearTimeout(scrollToFooter.failsafe);
    window.removeEventListener("scroll", onScroll);
    root.style.scrollSnapType = "";
  };
  const onScroll = () => {
    window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(() => {
      window.scrollTo({ top: root.scrollHeight, behavior: "instant" });
      settleTimer = window.setTimeout(restore, reduce ? 0 : 300);
    }, 200);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  scrollToFooter.failsafe = window.setTimeout(restore, 4000);
  footer.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "end" });
}

// Brand mark from the header design: white rounded tile + cyan squiggle.
function BrandMark() {
  return (
    <svg viewBox="16 13.25 36 36" className="h-9 w-9 shrink-0" aria-hidden="true">
      <path
        d="M16 23.25C16 17.7272 20.4772 13.25 26 13.25H42C47.5228 13.25 52 17.7272 52 23.25V39.25C52 44.7728 47.5228 49.25 42 49.25H26C20.4772 49.25 16 44.7728 16 39.25V23.25Z"
        fill="#F5F5F7"
      />
      <path
        d="M34.1126 27.4276C34.4094 27.4746 34.4694 27.4127 34.5087 27.1232C34.5731 26.6815 34.7266 25.9367 35.0852 25.1734C35.4734 24.3502 36.0918 23.4456 36.9566 22.84C37.685 22.3365 38.8789 21.7788 39.8031 21.5765C40.5592 21.4088 41.2676 21.3767 41.8754 21.4348C43.1246 21.5505 43.8155 21.9177 44.1624 22.3929C44.291 22.5704 44.3614 22.7894 44.3642 22.9312C44.3742 23.1676 44.2741 23.476 43.9448 23.7788C43.6243 24.0705 42.9407 24.4395 42.0085 24.7627C41.0409 25.0948 39.7186 25.4455 38.4005 25.7582C37.2968 26.0203 36.6689 26.2434 36.1446 26.4267C35.2724 26.7315 35.0095 27.6264 35.553 27.8997C36.3385 28.2946 36.8298 28.7076 37.2485 29.0587C37.8765 29.5898 38.6058 30.2147 39.5113 31.3417C40.3317 32.3752 41.6737 34.3477 42.1568 36.2622C42.6914 38.3642 42.3573 40.3576 41.2041 40.9143C40.0733 41.4609 38.5666 40.6721 37.5088 39.541C36.5025 38.4675 35.8001 37.203 35.1397 35.2525C34.567 33.576 34.3348 31.145 34.3358 29.8733C34.3358 29.4496 34.3291 29.3592 34.3457 28.9767C34.3841 28.6433 33.5125 28.3675 32.5757 28.9891C31.5097 29.6964 30.4653 30.9783 29.8487 31.7228C29.5805 32.0478 29.2169 32.5253 28.8316 33.0261C28.3237 33.6831 27.7631 34.3672 27.252 34.7497C26.4828 35.328 25.247 35.567 24.3814 34.9302C23.9002 34.5755 23.6441 33.9058 23.6361 33.2249C23.6289 32.7455 23.7441 32.3118 23.9762 31.8841C24.2662 31.3589 24.7436 30.7953 25.5004 30.1498C26.283 29.4866 27.5323 28.7364 28.7843 28.2177C30.6939 27.4249 32.75 27.1755 34.1126 27.4276Z"
        fillRule="evenodd"
        clipRule="evenodd"
        fill="#00C8FF"
      />
    </svg>
  );
}

// One card = one task, matching one numbered block in the report.
function createEmptyProject() {
  return {
    id: `proj_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    name: "",
    hours: "",
    status: "🟡 In Progress", // taste-skill-ignore: status emoji is message content, flows into WhatsApp output
    remaining: "",
    dependency: "",
    link: "",
    remarks: "",
  };
}

function getTodayFormattedDDMMYYYY() {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Dhaka",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).formatToParts(new Date());
    const day = parts.find((p) => p.type === "day")?.value || "01";
    const month = parts.find((p) => p.type === "month")?.value || "01";
    const year = parts.find((p) => p.type === "year")?.value || "2026";
    return `${day}-${month}-${year}`;
  } catch {
    const now = new Date();
    return `${String(now.getDate()).padStart(2, "0")}-${String(now.getMonth() + 1).padStart(2, "0")}-${now.getFullYear()}`;
  }
}

function parseHours(val) {
  if (val === "" || val === null || val === undefined) return 0;
  const num = Number(val);
  if (Number.isNaN(num) || !Number.isFinite(num) || num < 0) return 0;
  return num;
}

// Report style: 4h / 30m / 0h, and combined as "4h 30m".
function formatDuration(num) {
  const totalMinutes = Math.round(parseHours(num) * 60);
  if (totalMinutes <= 0) return "0h";
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}

// Only what the user actually filled in appears in the report — empty
// fields are omitted entirely rather than printed as placeholders.
function buildMessage(projects) {
  const dateStr = getTodayFormattedDDMMYYYY();
  const lines = ["Daily Task Update", `Date: ${dateStr}`];
  projects.forEach((proj, index) => {
    const num = index + 1;
    lines.push("");
    lines.push(`${num}. ${proj.name.trim() || `Task ${num}`}`);
    if (proj.hours !== "") lines.push(`* Hours: ${formatDuration(proj.hours)}`);
    if (proj.status.trim()) lines.push(`* Status: ${proj.status.trim()}`);
    if (proj.remaining.trim()) lines.push(`* Est. Remaining: ${proj.remaining.trim()}`);
    const dependency = proj.dependency.trim();
    if (dependency) lines.push(`* Next / Dependency: ${dependency}`);
    if (proj.link.trim()) lines.push(`* Link: ${proj.link.trim()}`);
    if (proj.remarks?.trim()) lines.push(`* Remarks: ${proj.remarks.trim()}`);
  });
  const total = projects.reduce((s, p) => s + parseHours(p.hours), 0);
  if (projects.some((p) => p.hours !== "")) {
    lines.push("");
    lines.push(`Total Working Hours: ${formatDuration(total)}`);
  }
  return lines.join("\n");
}

// Test layout (Mobbin-inspired grouped rows): borderless title + rows where
// the label sits left and the editable value sits right-aligned, Tiimo-style.
const titleInput =
  "h-auto border-0 bg-transparent px-0 py-1 text-[17px] font-semibold tracking-tight shadow-none placeholder:text-white/25 hover:bg-transparent focus-visible:border-transparent focus-visible:bg-transparent focus-visible:ring-0 dark:bg-transparent dark:hover:bg-transparent";
const rowInput =
  "h-11 border-0 bg-transparent px-0 text-right text-[14px] shadow-none placeholder:text-white/25 hover:bg-transparent focus-visible:border-transparent focus-visible:bg-transparent focus-visible:ring-0 dark:bg-transparent dark:hover:bg-transparent";
const rowIcon =
  "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-muted-foreground";

export default function App() {
  const [projects, setProjects] = useState(() => [createEmptyProject()]);
  // Footer firework sound: default ON, persisted. The module holds the
  // truth so the footer canvas can read it without prop drilling.
  const [soundOn, setSoundOn] = useState(() => !isMuted());

  // Pre-decode firework samples on load so the first barrage hits in sync.
  useEffect(() => {
    preloadSfx();
  }, []);
  const [toast, setToast] = useState(null);
  const [clock, setClock] = useState("");
  const [bubblePopKey, setBubblePopKey] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const pendingScrollRef = useRef(null);

  useEffect(() => {
    const update = () => {
      const now = new Date();
      const h = now.getHours();
      const m = String(now.getMinutes()).padStart(2, "0");
      const period = h >= 12 ? "PM" : "AM";
      const dh = h % 12 === 0 ? 12 : h % 12;
      setClock(`${dh}:${m} ${period}`);
    };
    update();
    const id = setInterval(update, 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setScrolled(window.scrollY > 8));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(id);
  }, [toast]);

  const totalHours = useMemo(() => projects.reduce((s, p) => s + parseHours(p.hours), 0), [projects]);
  const message = useMemo(() => buildMessage(projects), [projects]);
  const whatsappHref = useMemo(() => `https://wa.me/?text=${encodeURIComponent(message)}`, [message]);

  // Subtle preview pop — debounced so typing on phones doesn't jitter.
  useEffect(() => {
    const id = setTimeout(() => setBubblePopKey((k) => k + 1), 450);
    return () => clearTimeout(id);
  }, [message]);

  const updateProject = useCallback((id, field, value) => {
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
  }, []);

  const addProject = useCallback(() => {
    const project = createEmptyProject();
    pendingScrollRef.current = project.id;
    setProjects((prev) => [...prev, project]);
    setToast({ title: "Task added" });
  }, []);

  // After "Add Task", bring the new card into view so the snap takes
  // the user straight to its full-screen focus view. Wait for the
  // entrance animation to settle first, otherwise the scroll targets
  // the card mid-translate and lands a few pixels off the snap point.
  useEffect(() => {
    const id = pendingScrollRef.current;
    if (!id) return;
    pendingScrollRef.current = null;
    const timer = window.setTimeout(() => {
      document.getElementById(`task-card-${id}`)?.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "start",
      });
    }, 420);
    return () => clearTimeout(timer);
  }, [projects]);

  const removeProject = useCallback(
    (id) => {
      if (projects.length <= 1) {
        setToast({ title: "At least one task is required" });
        return;
      }
      setProjects((prev) => prev.filter((p) => p.id !== id));
      setToast({ title: "Task removed" });
    },
    [projects.length]
  );

  const copyMessage = useCallback(async () => {
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(message);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const ta = document.createElement("textarea");
        ta.value = message;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand("copy");
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    if (ok) {
      const pick = CELEBRATION_TOASTS[Math.floor(Math.random() * CELEBRATION_TOASTS.length)];
      setToast({ title: pick });
      // Finish-line moment: the confetti button has already fired its burst.
      // Footer show: 5 seconds of mass fireworks over the night market.
      window.dispatchEvent(new Event("nm-celebrate"));
      scrollToFooter();
    } else {
      setToast({ title: "Copy failed — select the preview manually" });
    }
  }, [message]);

  const resetAll = useCallback(() => {
    setProjects([createEmptyProject()]);
    setToast({ title: "Reset done" });
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Frosted bar that materializes on scroll (apple-design §12):
          invisible against the page ground at rest, translucent material
          with a bright edge once content slides underneath. */}
      <header
        className={cn(
          "site-header sticky top-0 z-30 h-14 sm:h-16",
          scrolled
            ? "is-scrolled border-b border-white/[0.08] bg-black/70 shadow-[0_8px_24px_rgb(0_0_0/0.35)] backdrop-blur-xl backdrop-saturate-150"
            : "border-b border-transparent bg-transparent"
        )}
      >
        <div className="mx-auto flex h-full max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <BrandMark />
            <div className="min-w-0">
              <h1 className="truncate text-[15px] font-semibold tracking-[-0.01em] text-foreground sm:text-[17px]">
                Musemind x GP Day End Report
              </h1>
              <p className="truncate text-xs text-muted-foreground sm:text-[13px]">
                Build your report. Share to WhatsApp.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSoundOn((v) => {
                  const next = !v;
                  setMuted(!next);
                  if (next) ensureUnlock();
                  return next;
                });
              }}
              aria-pressed={soundOn}
              aria-label={soundOn ? "Mute fireworks sound" : "Unmute fireworks sound"}
              title={soundOn ? "Mute fireworks sound" : "Unmute fireworks sound"}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-foreground transition-[background-color,transform] duration-100 hover:bg-white/20 active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
            >
              {soundOn ? <Volume2 className="h-[18px] w-[18px]" /> : <VolumeX className="h-[18px] w-[18px]" />}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-5xl grid-cols-1 items-start gap-5 px-4 pt-5 sm:gap-6 sm:px-6 sm:pt-8 lg:grid-cols-12">
        {/* Form column */}
        <section className="min-w-0 space-y-5 lg:col-span-7">
          <ReportHero />

          {/* Section header: a sticky zone break between the summary hero
              and the task list. Count + total read from the same source as
              the hero and preview, so the three can never disagree. */}
          <div className="sticky top-14 z-20 border-b border-white/[0.06] bg-background px-1 pb-2.5 pt-3 sm:top-16">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.06] bg-white/[0.06]">
                  <ListTodo className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                </span>
                <h2 className="text-[17px] font-semibold tracking-tight">Tasks</h2>
                <span
                  aria-hidden="true"
                  className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary/15 px-1.5 text-[11px] font-semibold tabular-nums text-primary"
                >
                  {projects.length}
                </span>
              </div>
              <p className="shrink-0 text-[13px] tabular-nums text-muted-foreground">
                {projects.length === 1 ? "1 task" : `${projects.length} tasks`} · {formatDuration(totalHours)}
              </p>
            </div>
            {/* Day-progress track: total hours toward an 8h day, kept small
                under the zone summary where the total is actually read. */}
            <div
              className="mt-2.5 h-[3px] overflow-hidden rounded-full bg-white/[0.06]"
              role="progressbar"
              aria-label="Hours logged toward an 8 hour day"
              aria-valuemin={0}
              aria-valuemax={8}
              aria-valuenow={Math.min(totalHours, 8)}
            >
              <div
                className="h-full rounded-full bg-[#30d158] transition-[width] duration-500 motion-reduce:transition-none"
                style={{ width: `${Math.min(100, (totalHours / 8) * 100)}%` }}
              />
            </div>
          </div>

          <div className="space-y-4">
            {projects.map((project, idx) => (
              <Card
                key={project.id}
                id={`task-card-${project.id}`}
                className="task-card animate-card-in relative overflow-hidden rounded-[24px] border-white/[0.06]"
              >
                {/* Status bookmark: ribbon tab hanging from the top-right
                    edge, filled with the task's status colour. */}
                <svg
                  width="12"
                  height="18"
                  viewBox="0 0 18 26"
                  aria-hidden="true"
                  className="absolute top-0 right-5 z-10 transition-[fill] duration-300 motion-reduce:transition-none"
                  style={{ fill: statusTone(project.status)?.text ?? "rgb(255 255 255 / 0.25)" }}
                >
                  <path d="M0 0h18v26l-9-7-9 7Z" />
                </svg>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/[0.1] text-xs font-semibold tabular-nums text-foreground">
                        {idx + 1}
                      </span>
                      <span className="text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
                        Task {String(idx + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 pr-[20px]">
                      {projects.length > 1 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeProject(project.id)}
                          aria-label={`Remove task ${idx + 1}`}
                          className="h-9 w-9 rounded-full p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 />
                        </Button>
                      )}
                    </div>
                  </div>
                  <Label htmlFor={`name-${project.id}`} className="sr-only">
                    Task name
                  </Label>
                  <Input
                    id={`name-${project.id}`}
                    placeholder="What did you work on?"
                    value={project.name}
                    onChange={(e) => updateProject(project.id, "name", e.target.value)}
                    className={cn(titleInput, "mt-2")}
                  />
                  <div className="mt-4">
                    <HoursRuler
                    id={`hours-${project.id}`}
                    value={project.hours}
                    onChange={(v) => updateProject(project.id, "hours", v)}
                  />

                  </div>

                  {/* Status quick-picker: segmented track (Tiimo value pills,
                      merged). The full status text stays editable in the
                      grouped rows below. */}
                  <div
                    className="mt-4 grid grid-cols-2 gap-1.5 rounded-[28px] bg-white/[0.06] p-1.5 sm:grid-cols-4 sm:gap-1 sm:rounded-full sm:p-1"
                    role="group"
                    aria-label="Status presets"
                  >
                    {STATUS_PRESETS.map((preset) => {
                      const active = project.status.trim() === preset.value;
                      const tone = preset.tone === "none" ? null : STATUS_TONES[preset.tone].text;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          aria-pressed={active}
                          aria-label={preset.label}
                          onClick={() => updateProject(project.id, "status", preset.value)}
                          style={
                            active
                              ? tone
                                ? { backgroundColor: `${tone}26`, color: tone }
                                : { backgroundColor: "rgb(255 255 255 / 0.14)", color: "var(--foreground)" }
                              : undefined
                          }
                          className={cn(
                            "inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full px-2 text-[12.5px] font-medium whitespace-nowrap transition-colors active:scale-95 sm:h-9",
                            active ? "animate-pill-pop" : "text-muted-foreground hover:bg-white/[0.08] hover:text-foreground"
                          )}
                        >
                          {tone ? (
                            <span
                              aria-hidden="true"
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ backgroundColor: tone }}
                            />
                          ) : (
                            <span
                              aria-hidden="true"
                              className="h-2 w-2 shrink-0 rounded-full border border-current opacity-70"
                            />
                          )}
                          {preset.short}
                        </button>
                      );
                    })}
                  </div>

                  {/* Grouped property rows: icon + label left, value right
                      (Tiimo / Structured detail rows with hairlines). */}
                  <div className="mt-4 divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.05] bg-white/[0.04]">
                    <div className="flex flex-col px-4 py-2.5 sm:flex-row sm:items-center sm:gap-3 sm:py-0">
                      <div className="flex shrink-0 items-center gap-3">
                        <span className={rowIcon} aria-hidden="true">
                          <Flag className="h-4 w-4" />
                        </span>
                        <Label htmlFor={`status-${project.id}`} className="shrink-0 text-[13px] font-medium text-foreground/90">
                          Status
                        </Label>
                      </div>
                      <Input
                        id={`status-${project.id}`}
                        placeholder="Custom status…"
                        value={project.status}
                        onChange={(e) => updateProject(project.id, "status", e.target.value)}
                        className={cn(rowInput, "min-w-0 flex-1 pl-11 text-left sm:pl-0 sm:text-right")}
                      />
                    </div>
                    <div className="flex flex-col px-4 py-2.5 sm:flex-row sm:items-center sm:gap-3 sm:py-0">
                      <div className="flex shrink-0 items-center gap-3">
                        <span className={rowIcon} aria-hidden="true">
                          <Timer className="h-4 w-4" />
                        </span>
                        <Label htmlFor={`remaining-${project.id}`} className="shrink-0 text-[13px] font-medium text-foreground/90">
                          Est. remaining
                        </Label>
                      </div>
                      <Input
                        id={`remaining-${project.id}`}
                        placeholder="~3h"
                        value={project.remaining}
                        onChange={(e) => updateProject(project.id, "remaining", e.target.value)}
                        className={cn(rowInput, "min-w-0 flex-1 pl-11 text-left sm:pl-0 sm:text-right")}
                      />
                    </div>
                    <div className="flex flex-col px-4 py-2.5 sm:flex-row sm:items-center sm:gap-3 sm:py-0">
                      <div className="flex shrink-0 items-center gap-3">
                        <span className={rowIcon} aria-hidden="true">
                          <CornerUpRight className="h-4 w-4" />
                        </span>
                        <Label htmlFor={`dependency-${project.id}`} className="shrink-0 text-[13px] font-medium text-foreground/90">
                          Next / dependency
                        </Label>
                      </div>
                      <Input
                        id={`dependency-${project.id}`}
                        placeholder="Fuad Bhai review"
                        value={project.dependency}
                        onChange={(e) => updateProject(project.id, "dependency", e.target.value)}
                        className={cn(rowInput, "min-w-0 flex-1 pl-11 text-left sm:pl-0 sm:text-right")}
                      />
                    </div>
                    <div className="flex flex-col px-4 py-2.5 sm:flex-row sm:items-center sm:gap-3 sm:py-0">
                      <div className="flex shrink-0 items-center gap-3">
                        <span className={rowIcon} aria-hidden="true">
                          <Link2 className="h-4 w-4" />
                        </span>
                        <Label htmlFor={`link-${project.id}`} className="shrink-0 text-[13px] font-medium text-foreground/90">
                          Link
                        </Label>
                      </div>
                      <Input
                        id={`link-${project.id}`}
                        type="url"
                        inputMode="url"
                        placeholder="figma.com/design/…"
                        value={project.link}
                        onChange={(e) => updateProject(project.id, "link", e.target.value)}
                        className={cn(rowInput, "min-w-0 flex-1 pl-11 text-left sm:pl-0 sm:text-right")}
                      />
                    </div>
                  </div>

                  {/* Remarks: free-form, optional, multi-line. Full-width so
                      it works the same stacked on mobile and inline on desktop. */}
                  <div className="mt-4 space-y-1.5">
                    <Label htmlFor={`remarks-${project.id}`} className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
                      <StickyNote className="h-3.5 w-3.5" aria-hidden="true" />
                      Remarks
                      <span className="text-white/30">(optional)</span>
                    </Label>
                    <textarea
                      id={`remarks-${project.id}`}
                      rows={2}
                      placeholder="Anything else to note…"
                      value={project.remarks}
                      onChange={(e) => updateProject(project.id, "remarks", e.target.value)}
                      onInput={(e) => {
                        const el = e.currentTarget;
                        el.style.height = "auto";
                        el.style.height = `${el.scrollHeight}px`;
                      }}
                      className="min-h-[52px] w-full resize-none overflow-hidden rounded-2xl border border-transparent bg-black/[0.04] px-4 py-3 text-[15px] leading-relaxed text-foreground shadow-none transition-colors outline-none placeholder:text-white/25 hover:bg-black/[0.06] focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-ring/30 dark:bg-white/[0.08] dark:hover:bg-white/[0.1] dark:focus-visible:bg-card"
                    />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Add Task sits right under the last card so the user never
              has to scroll back up to reach it (all screen sizes). */}
          <Button
            onClick={addProject}
            className="h-12 w-full rounded-full text-[15px]"
          >
            <Plus />
            Add Task
          </Button>

        </section>

        {/* Preview column */}
        <aside className="min-w-0 space-y-4 lg:col-span-5 lg:sticky lg:top-[68px]">
          <Card className="overflow-hidden rounded-[20px] border-white/[0.06]">
            {/* macOS window dots */}
            <div className="flex items-center gap-2 border-b border-white/[0.06] px-5 py-3.5">
              <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
              <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
              <span className="h-3 w-3 rounded-full bg-[#28c840]" />
              <span className="ml-2 text-[13px] font-medium text-muted-foreground">Preview</span>
              <span className="ml-auto text-xs tabular-nums text-muted-foreground">{message.length}</span>
            </div>

            <div className={cn("px-4 py-4 sm:px-5", "preview-surface")}>
              <div
                key={bubblePopKey}
                className={cn(
                  "animate-bubble-pop rounded-2xl rounded-tl-md p-4",
                  "bg-[#005c4b] text-white"
                )}
              >
                <pre className="whitespace-pre-wrap break-words font-sans text-[13px] leading-relaxed sm:text-sm">
                  {message}
                </pre>
                <div
                  className={cn(
                    "mt-2 flex select-none items-center justify-end gap-1 text-[11px]",
                    "text-white/70"
                  )}
                >
                  <span className="tabular-nums">{clock}</span>
                  <svg className="h-3.5 w-3.5 text-[#53bdeb]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2 12l5 5L19 5" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l5 5L22 7" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 p-4 sm:p-5">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <ConfettiButton
                  onCelebrate={copyMessage}
                  hint={null}
                  className="w-full [&>div]:w-full [&_button]:h-12 [&_button]:w-full [&_button]:text-[15px] [&_button]:font-semibold"
                >
                  <span className="inline-flex items-center gap-2">
                    <Copy className="h-[18px] w-[18px]" />
                    Hold to copy
                  </span>
                </ConfettiButton>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#25d366] px-4 text-[15px] font-semibold text-[#06281c] transition-colors hover:bg-[#1fb857] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <MessageCircle className="h-[18px] w-[18px]" />
                  WhatsApp
                </a>
              </div>
              <Button
                variant="ghost"
                onClick={resetAll}
                className="h-11 w-full rounded-full text-[15px] font-medium text-muted-foreground hover:text-destructive"
              >
                <Trash2 />
                Clear
              </Button>
            </div>
          </Card>

        </aside>
      </main>

      <NightMarketFooter />

      {/* iOS-style floating banner */}
      {toast && (
        <div
          className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center justify-center gap-2 rounded-full bg-foreground/90 px-5 py-3 text-center text-sm font-medium text-background shadow-lg">
            <Check className="h-4 w-4 shrink-0" />
            <span className="truncate">{toast.title}</span>
          </div>
        </div>
      )}
    </div>
  );
}
