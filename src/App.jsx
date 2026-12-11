import { useCallback, useEffect, useMemo, useState } from "react";
import confetti from "canvas-confetti";
import {
  Plus,
  Trash2,
  Copy,
  Check,
  MessageCircle,
  RotateCcw,
  Moon,
  Sun,
  Link2,
  AtSign,
} from "lucide-react";
import { cn } from "./lib/utils";
import { Button } from "./components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./components/ui/card";
import { Input } from "./components/ui/input";
import { Label } from "./components/ui/label";
// Footer v2 (photo card). V1 dark band is preserved in
// src/components/CreatorFooter.jsx + tag `footer-v1-dark-band`.
import CreatorFooter from "./components/CreatorFooterV2";

const DEFAULT_MENTIONS = "@⁨Tasnia Apu MM⁩  apu @⁨Jahid bhai MM⁩";

const STATUS_PRESETS = [
  { label: "🟡 In progress", value: "🟡 work in progress" },
  { label: "🔴 Need feedback", value: "🔴 Need feedback from " },
  { label: "✅ Completed", value: "✅ Completed" },
  { label: "🔵 In review", value: "🔵 In review" },
];

const CELEBRATION_TOASTS = [
  "Copied — now go touch grass 🌿",
  "Report sent. Brain officially logged off 🧠💤",
  "Pixels pushed. You did good ✨",
  "Done for today — rest those eyes 👀💤",
];

const CONFETTI_COLORS = ["#25d366", "#0a84ff", "#ffd60a", "#ff453a", "#a78bfa", "#ffffff"];

// Full celebration: staggered cannon volleys, ~2.6s. Skips entirely for
// reduced-motion users (the toast alone is the reward there).
function fireCelebration() {
  try {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  } catch {
    /* ignore — celebrate anyway */
  }
  const base = { colors: CONFETTI_COLORS, disableForReducedMotion: true, zIndex: 80 };
  confetti({ ...base, particleCount: 90, spread: 80, startVelocity: 42, origin: { y: 0.6 } });
  window.setTimeout(() => {
    confetti({ ...base, particleCount: 55, angle: 60, spread: 60, origin: { x: 0, y: 0.7 } });
    confetti({ ...base, particleCount: 55, angle: 120, spread: 60, origin: { x: 1, y: 0.7 } });
  }, 180);
  window.setTimeout(() => {
    confetti({ ...base, particleCount: 110, spread: 110, startVelocity: 32, scalar: 0.9, origin: { y: 0.5 } });
  }, 550);
  window.setTimeout(() => {
    confetti({ ...base, particleCount: 40, spread: 130, startVelocity: 26, scalar: 0.8, origin: { y: 0.4 } });
  }, 1100);
}

function hoursMood(total) {
  if (total <= 0) return "blank canvas — add your first hour";
  if (total < 4) return "warming up…";
  if (total < 8) return "half-day hero 💪";
  if (total <= 8) return "full day — survived 🎉";
  return "overtime legend — go home 🏠";
}

function initialDark() {
  try {
    const h = new Date().getHours();
    return h >= 17 || h < 6;
  } catch {
    return false;
  }
}

function eveningNow() {
  try {
    const h = new Date().getHours();
    return h >= 17 || h < 5;
  } catch {
    return false;
  }
}

function createEmptyProject() {
  return {
    id: `proj_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    name: "",
    hours: "",
    status: "🟡 work in progress",
    figmaLink: "",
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

function formatNumberClean(num) {
  return Number.isInteger(num) ? String(num) : String(Math.round(num * 100) / 100);
}

function buildMessage(projects, mentions) {
  const dateStr = getTodayFormattedDDMMYYYY();
  const lines = ["Daily Task Update", `Date: ${dateStr}`];
  projects.forEach((proj, index) => {
    const num = index + 1;
    lines.push("");
    lines.push(`${num}. ${proj.name.trim() || `Project ${num}`}`);
    lines.push("");
    lines.push(`* Total Hours: ${formatNumberClean(parseHours(proj.hours))} hours`);
    lines.push(`* Delivery Status: ${proj.status.trim() || "🟡 work in progress"}`);
    lines.push(`* Figma Link: ${proj.figmaLink.trim() || "N/A"}`);
  });
  const total = projects.reduce((s, p) => s + parseHours(p.hours), 0);
  lines.push("");
  lines.push(`Total Working Hours: ${formatNumberClean(total)} hours`);
  if (mentions.trim()) {
    lines.push("");
    lines.push(mentions.trim());
  }
  return lines.join("\n");
}

const fieldInput =
  "h-12 rounded-2xl border-transparent bg-black/[0.04] px-4 text-[15px] shadow-none transition-colors hover:bg-black/[0.06] focus-visible:border-ring focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-ring/30 dark:bg-white/[0.08] dark:hover:bg-white/[0.1] dark:focus-visible:bg-card";

export default function App() {
  const [dark, setDark] = useState(initialDark);
  const [projects, setProjects] = useState(() => [createEmptyProject()]);
  const [mentions, setMentions] = useState(DEFAULT_MENTIONS);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState(null);
  const [clock, setClock] = useState("");
  const [bubblePopKey, setBubblePopKey] = useState(0);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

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
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(id);
  }, [toast]);

  const totalHours = useMemo(() => projects.reduce((s, p) => s + parseHours(p.hours), 0), [projects]);
  const message = useMemo(() => buildMessage(projects, mentions), [projects, mentions]);
  const whatsappHref = useMemo(() => `https://wa.me/?text=${encodeURIComponent(message)}`, [message]);
  const mood = useMemo(() => hoursMood(totalHours), [totalHours]);
  const dayProgress = useMemo(() => Math.min(totalHours / 8, 1), [totalHours]);

  // Subtle preview pop — debounced so typing on phones doesn't jitter.
  useEffect(() => {
    const id = setTimeout(() => setBubblePopKey((k) => k + 1), 450);
    return () => clearTimeout(id);
  }, [message]);

  const updateProject = useCallback((id, field, value) => {
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
  }, []);

  const addProject = useCallback(() => {
    setProjects((prev) => [...prev, createEmptyProject()]);
    setToast({ title: "Project added" });
  }, []);

  const removeProject = useCallback(
    (id) => {
      if (projects.length <= 1) {
        setToast({ title: "At least one project is required" });
        return;
      }
      setProjects((prev) => prev.filter((p) => p.id !== id));
      setToast({ title: "Project removed" });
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
      setCopied(true);
      const pick = CELEBRATION_TOASTS[Math.floor(Math.random() * CELEBRATION_TOASTS.length)];
      setToast({ title: pick });
      // Finish-line moment: full confetti volley. Never blocks the copy.
      fireCelebration();
      setTimeout(() => setCopied(false), 2000);
    } else {
      setToast({ title: "Copy failed — select the preview manually" });
    }
  }, [message]);

  const resetAll = useCallback(() => {
    setProjects([createEmptyProject()]);
    setMentions(DEFAULT_MENTIONS);
    setToast({ title: "Reset done" });
  }, []);

  const notify = useCallback((title) => {
    setToast({ title });
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Frosted Apple-style bar */}
      <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-background/70 backdrop-blur-xl backdrop-saturate-150 dark:border-white/10">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-foreground text-[17px] font-semibold text-background">
              ✓
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-[15px] font-semibold tracking-tight sm:text-[17px]">
                Daily Standup
              </h1>
              <p className="truncate text-xs text-muted-foreground sm:text-[13px]">
                {eveningNow() ? "Long day? Wrap this in 30 seconds 🌙" : "Build your report. Share to WhatsApp."}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full bg-black/[0.04] px-3 py-1.5 text-xs font-medium text-muted-foreground sm:inline-flex dark:bg-white/10">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
              Live
            </span>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setDark((d) => !d)}
              aria-label="Toggle appearance"
              className="h-9 w-9 rounded-full"
            >
              {dark ? <Sun /> : <Moon />}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-5xl grid-cols-1 items-start gap-5 px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-5 sm:gap-6 sm:px-6 sm:pt-8 lg:grid-cols-12">
        {/* Form column */}
        <section className="min-w-0 space-y-5 lg:col-span-7">
          {/* Total */}
          <Card className="rounded-[20px] border-black/[0.06] shadow-[0_1px_2px_rgb(0_0_0/0.04)] dark:border-white/10">
            <CardContent className="p-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[17px] font-semibold tracking-tight">Today&apos;s report</p>
                  <p className="text-[13px] text-muted-foreground">
                    {getTodayFormattedDDMMYYYY()} · auto-added to your message
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[28px] font-semibold tabular-nums leading-none tracking-tight">
                    {formatNumberClean(totalHours)}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">{totalHours === 1 ? "hour" : "hours"}</p>
                </div>
              </div>
              <p className="mt-2 text-[13px] font-medium text-muted-foreground" aria-live="polite">
                {mood}
              </p>
              <div className="mt-3">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="sr-only">Workday progress</span>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {formatNumberClean(Math.min(totalHours, 8))}/8h
                  </span>
                </div>
                <div
                  className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/[0.07] dark:bg-white/10"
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
            </CardContent>
          </Card>

          {/* Section heading */}
          <div className="flex flex-col gap-3 px-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold tracking-tight">Projects</h2>
              <p className="text-[13px] text-muted-foreground">Hours, status and Figma link per project.</p>
            </div>
            <Button
              onClick={addProject}
              className="h-11 w-full rounded-full px-5 text-[15px] sm:w-auto"
            >
              <Plus />
              Add Project
            </Button>
          </div>

          <div className="space-y-4">
            {projects.map((project, idx) => (
              <Card
                key={project.id}
                className="animate-card-in rounded-[20px] border-black/[0.06] shadow-[0_1px_2px_rgb(0_0_0/0.04)] dark:border-white/10"
              >
                <CardHeader className="flex-row items-center justify-between space-y-0 p-5 pb-0">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black/[0.05] text-xs font-semibold tabular-nums dark:bg-white/10">
                      {idx + 1}
                    </span>
                    <CardTitle className="text-[15px] font-semibold tracking-tight">
                      {project.name.trim() ? project.name.trim() : `Project ${idx + 1}`}
                    </CardTitle>
                  </div>
                  {projects.length > 1 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeProject(project.id)}
                      aria-label={`Remove project ${idx + 1}`}
                      className="h-9 w-9 rounded-full p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 />
                    </Button>
                  )}
                </CardHeader>
                <CardContent className="space-y-4 p-5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor={`name-${project.id}`} className="text-[13px] text-muted-foreground">
                        Project
                      </Label>
                      <Input
                        id={`name-${project.id}`}
                        placeholder="Squad Pack"
                        value={project.name}
                        onChange={(e) => updateProject(project.id, "name", e.target.value)}
                        className={fieldInput}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor={`hours-${project.id}`} className="text-[13px] text-muted-foreground">
                        Hours
                      </Label>
                      <Input
                        id={`hours-${project.id}`}
                        type="number"
                        min="0"
                        max="24"
                        step="0.5"
                        inputMode="decimal"
                        placeholder="4"
                        value={project.hours}
                        onChange={(e) => updateProject(project.id, "hours", e.target.value)}
                        className={cn(fieldInput, "tabular-nums")}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor={`status-${project.id}`} className="text-[13px] text-muted-foreground">
                      Status
                    </Label>
                    <Input
                      id={`status-${project.id}`}
                      placeholder="🔴 Need feedback from Fuad Bhai"
                      value={project.status}
                      onChange={(e) => updateProject(project.id, "status", e.target.value)}
                      className={fieldInput}
                    />
                    <div className="flex flex-wrap gap-2 pt-1.5" role="group" aria-label="Status presets">
                      {STATUS_PRESETS.map((preset) => {
                        const active =
                          project.status.trim() === preset.value.trim() ||
                          (preset.value === "🔴 Need feedback from " &&
                            project.status.startsWith("🔴 Need feedback from"));
                        return (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => updateProject(project.id, "status", preset.value)}
                            className={cn(
                              "inline-flex min-h-[32px] cursor-pointer items-center rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors active:scale-95",
                              active
                                ? "animate-pill-pop bg-primary text-primary-foreground"
                                : "bg-black/[0.04] text-foreground hover:bg-black/[0.07] dark:bg-white/[0.08] dark:hover:bg-white/[0.12]"
                            )}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor={`figma-${project.id}`} className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
                      <Link2 className="h-3.5 w-3.5" />
                      Figma link
                    </Label>
                    <Input
                      id={`figma-${project.id}`}
                      type="url"
                      inputMode="url"
                      placeholder="figma.com/design/…"
                      value={project.figmaLink}
                      onChange={(e) => updateProject(project.id, "figmaLink", e.target.value)}
                      className={cn(fieldInput, "font-mono")}
                    />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="rounded-[20px] border-black/[0.06] shadow-[0_1px_2px_rgb(0_0_0/0.04)] dark:border-white/10">
            <CardHeader className="p-5 pb-0">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
                  <AtSign className="h-4 w-4 text-muted-foreground" />
                  Mentions
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setMentions(DEFAULT_MENTIONS);
                    setToast({ title: "Mentions reset" });
                  }}
                  className="h-8 rounded-full px-3 text-[13px] font-medium text-primary hover:bg-primary/10 hover:text-primary"
                >
                  <RotateCcw />
                  Reset
                </Button>
              </div>
              <CardDescription className="text-[13px]">Added to the bottom of your message.</CardDescription>
            </CardHeader>
            <CardContent className="p-5">
              <Input value={mentions} onChange={(e) => setMentions(e.target.value)} className={fieldInput} />
            </CardContent>
          </Card>
        </section>

        {/* Preview column */}
        <aside className="min-w-0 space-y-4 lg:col-span-5 lg:sticky lg:top-[68px]">
          <Card className="overflow-hidden rounded-[20px] border-black/[0.06] shadow-[0_1px_2px_rgb(0_0_0/0.04)] dark:border-white/10">
            {/* macOS window dots */}
            <div className="flex items-center gap-2 border-b border-black/[0.06] px-5 py-3.5 dark:border-white/10">
              <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
              <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
              <span className="h-3 w-3 rounded-full bg-[#28c840]" />
              <span className="ml-2 text-[13px] font-medium text-muted-foreground">Preview</span>
              <span className="ml-auto text-xs tabular-nums text-muted-foreground">{message.length}</span>
            </div>

            <div className={cn("px-4 py-4 sm:px-5", dark ? "bg-[#0b141a]" : "bg-[#f5f5f7]")}>
              <div
                key={bubblePopKey}
                className={cn(
                  "animate-bubble-pop rounded-2xl rounded-tl-md p-4",
                  dark ? "bg-[#005c4b] text-white" : "bg-white text-[#1d1d1f] shadow-sm"
                )}
              >
                <pre className="whitespace-pre-wrap break-words font-sans text-[13px] leading-relaxed sm:text-sm">
                  {message}
                </pre>
                <div
                  className={cn(
                    "mt-2 flex select-none items-center justify-end gap-1 text-[11px]",
                    dark ? "text-white/70" : "text-muted-foreground"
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
                <Button onClick={copyMessage} className="h-12 rounded-full text-[15px] font-semibold">
                  {copied ? <Check /> : <Copy />}
                  {copied ? "Copied" : "Copy"}
                </Button>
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

          <p className="px-2 text-center text-xs leading-relaxed text-muted-foreground sm:text-left">
            Tap a status pill to fill the field, then type the reviewer&apos;s name.
          </p>
        </aside>
      </main>

      <CreatorFooter notify={notify} />

      {/* iOS-style floating banner */}
      {toast && (
        <div
          className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center justify-center gap-2 rounded-full bg-foreground/90 px-5 py-3 text-center text-sm font-medium text-background shadow-lg backdrop-blur-xl">
            <Check className="h-4 w-4 shrink-0" />
            <span className="truncate">{toast.title}</span>
          </div>
        </div>
      )}
    </div>
  );
}
