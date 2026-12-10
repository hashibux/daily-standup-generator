import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Trash2,
  Copy,
  Check,
  MessageCircle,
  RotateCcw,
  Moon,
  Sun,
  Clock3,
  Link2,
  Briefcase,
  ClipboardList,
  Sparkles,
  AtSign,
} from "lucide-react";
import { cn } from "./lib/utils";
import { Button } from "./components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./components/ui/card";
import { Input } from "./components/ui/input";
import { Label } from "./components/ui/label";
import { Badge } from "./components/ui/badge";
import { Separator } from "./components/ui/separator";

const DEFAULT_MENTIONS = "@⁨Tasnia Apu MM⁩  apu @⁨Jahid bhai MM⁩";

const STATUS_PRESETS = [
  { label: "🟡 work in progress", value: "🟡 work in progress" },
  { label: "🔴 Need feedback from …", value: "🔴 Need feedback from " },
  { label: "✅ Completed", value: "✅ Completed" },
  { label: "🔵 In review", value: "🔵 In review" },
];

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

export default function App() {
  const [dark, setDark] = useState(true);
  const [projects, setProjects] = useState(() => [createEmptyProject()]);
  const [mentions, setMentions] = useState(DEFAULT_MENTIONS);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState(null);
  const [clock, setClock] = useState("");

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
    const id = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(id);
  }, [toast]);

  const totalHours = useMemo(() => projects.reduce((s, p) => s + parseHours(p.hours), 0), [projects]);
  const message = useMemo(() => buildMessage(projects, mentions), [projects, mentions]);
  const whatsappHref = useMemo(() => `https://wa.me/?text=${encodeURIComponent(message)}`, [message]);

  const updateProject = useCallback((id, field, value) => {
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
  }, []);

  const addProject = useCallback(() => {
    setProjects((prev) => [...prev, createEmptyProject()]);
    setToast({ title: "Project added", desc: "A new empty project block is ready." });
  }, []);

  const removeProject = useCallback(
    (id) => {
      if (projects.length <= 1) {
        setToast({ title: "Cannot remove", desc: "At least one project block is required.", tone: "warn" });
        return;
      }
      setProjects((prev) => prev.filter((p) => p.id !== id));
      setToast({ title: "Project removed", desc: "The block was deleted." });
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
      setToast({ title: "Copied to clipboard", desc: "Paste it straight into WhatsApp." });
      setTimeout(() => setCopied(false), 2000);
    } else {
      setToast({ title: "Copy failed", desc: "Select the preview text and copy manually.", tone: "warn" });
    }
  }, [message]);

  const resetAll = useCallback(() => {
    setProjects([createEmptyProject()]);
    setMentions(DEFAULT_MENTIONS);
    setToast({ title: "Reset done", desc: "Back to one empty project with default mentions." });
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow">
              <ClipboardList className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight sm:text-xl">Daily Standup Update Generator</h1>
              <p className="text-xs text-muted-foreground sm:text-sm">
                shadcn edition · dark mode · share straight to WhatsApp
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              Live Sync Active
            </Badge>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setDark((d) => !d)}
              aria-label="Toggle dark mode"
              title={dark ? "Switch to light mode" : "Switch to dark mode"}
            >
              {dark ? <Sun /> : <Moon />}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl grid-cols-1 items-start gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:py-8">
        {/* Left column */}
        <section className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Sparkles className="h-4 w-4 text-primary" />
                  Report Summary
                </CardTitle>
                <CardDescription>Today&apos;s date is added automatically (Asia/Dhaka)</CardDescription>
              </div>
              <div className="flex items-center gap-3 rounded-xl border bg-muted/50 px-3.5 py-2">
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Total Hours
                </span>
                <span className="text-base font-bold tabular-nums text-primary">
                  {formatNumberClean(totalHours)} {totalHours === 1 ? "hour" : "hours"}
                </span>
              </div>
            </CardHeader>
          </Card>

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 px-1">
              <div>
                <h2 className="flex items-center gap-2 text-base font-semibold">
                  <Briefcase className="h-4 w-4 text-muted-foreground" />
                  Projects Worked On
                </h2>
                <p className="text-xs text-muted-foreground">
                  Add one or more projects with hours, delivery status, and Figma links
                </p>
              </div>
              <Button onClick={addProject} className="shrink-0">
                <Plus />
                Add Another Project
              </Button>
            </div>

            <div className="space-y-4">
              {projects.map((project, idx) => (
                <Card key={project.id} className="overflow-hidden">
                  <CardHeader className="flex-row items-center justify-between space-y-0 border-b pb-4">
                    <div className="flex items-center gap-2.5">
                      <Badge>{String(idx + 1).padStart(2, "0")}</Badge>
                      <CardTitle className="text-sm">
                        {project.name.trim() ? project.name.trim() : `Project ${idx + 1}`}
                      </CardTitle>
                    </div>
                    {projects.length > 1 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeProject(project.id)}
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 />
                        Remove
                      </Button>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-4 pt-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                      <div className="space-y-2 sm:col-span-8">
                        <Label htmlFor={`name-${project.id}`}>Project Name</Label>
                        <Input
                          id={`name-${project.id}`}
                          placeholder={idx === 0 ? "e.g., Squad Pack" : "e.g., Refer and Earn"}
                          value={project.name}
                          onChange={(e) => updateProject(project.id, "name", e.target.value)}
                        />
                      </div>
                      <div className="space-y-2 sm:col-span-4">
                        <Label htmlFor={`hours-${project.id}`}>Hours</Label>
                        <Input
                          id={`hours-${project.id}`}
                          type="number"
                          min="0"
                          max="24"
                          step="0.5"
                          inputMode="decimal"
                          placeholder="e.g., 4"
                          value={project.hours}
                          onChange={(e) => updateProject(project.id, "hours", e.target.value)}
                          className="tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor={`status-${project.id}`}>Delivery Status</Label>
                      <Input
                        id={`status-${project.id}`}
                        placeholder="e.g., 🔴 Need feedback from Fuad Bhai"
                        value={project.status}
                        onChange={(e) => updateProject(project.id, "status", e.target.value)}
                      />
                      <div className="flex flex-wrap gap-1.5 pt-1" role="group" aria-label="Status presets">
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
                                "inline-flex cursor-pointer items-center rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                                active
                                  ? "border-primary/50 bg-primary/15 text-primary"
                                  : "border-border bg-secondary text-secondary-foreground hover:bg-secondary/70"
                              )}
                            >
                              {preset.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor={`figma-${project.id}`} className="flex items-center gap-1.5">
                        <Link2 className="h-3.5 w-3.5 text-muted-foreground" />
                        Figma Link
                      </Label>
                      <Input
                        id={`figma-${project.id}`}
                        type="url"
                        inputMode="url"
                        placeholder="https://www.figma.com/design/..."
                        value={project.figmaLink}
                        onChange={(e) => updateProject(project.id, "figmaLink", e.target.value)}
                        className="font-mono text-[13px]"
                      />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <AtSign className="h-4 w-4 text-muted-foreground" />
                  Footer Mentions
                </CardTitle>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setMentions(DEFAULT_MENTIONS);
                    setToast({ title: "Mentions reset", desc: "Default team tags restored." });
                  }}
                >
                  <RotateCcw />
                  Reset Mentions
                </Button>
              </div>
              <CardDescription>Appended at the bottom of your standup message.</CardDescription>
            </CardHeader>
            <CardContent>
              <Input value={mentions} onChange={(e) => setMentions(e.target.value)} />
            </CardContent>
          </Card>
        </section>

        {/* Right column */}
        <aside className="space-y-4 lg:col-span-5 lg:sticky lg:top-20">
          <Card className="overflow-hidden py-0">
            <div className="flex items-center justify-between gap-2 bg-zinc-950 px-5 py-4 text-white dark:bg-black">
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                <h2 className="text-sm font-semibold tracking-tight sm:text-base">Live WhatsApp Preview</h2>
              </div>
              <span className="text-xs tabular-nums text-zinc-400">{message.length} chars</span>
            </div>

            <div className={cn("border-b p-4 sm:p-5", dark ? "bg-[#0b141a]" : "bg-[#efeae2]")}>
              <div
                className={cn(
                  "rounded-2xl rounded-tl-sm border p-4 shadow-sm",
                  dark
                    ? "border-white/10 bg-[#005c4b] text-white"
                    : "border-emerald-900/10 bg-[#d9fdd3] text-slate-900"
                )}
              >
                <pre className="whitespace-pre-wrap break-words font-sans text-xs leading-relaxed sm:text-[13.5px]">
                  {message}
                </pre>
                <div
                  className={cn(
                    "mt-2 flex select-none items-center justify-end gap-1 text-[11px]",
                    dark ? "text-white/70" : "text-slate-600"
                  )}
                >
                  <span className="tabular-nums">{clock}</span>
                  <svg className="h-3.5 w-3.5 text-sky-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2 12l5 5L19 5" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l5 5L22 7" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="space-y-3 p-4 sm:p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Button onClick={copyMessage} variant={copied ? "default" : "secondary"} className="h-11">
                  {copied ? <Check /> : <Copy />}
                  {copied ? "Copied!" : "Copy for WhatsApp"}
                </Button>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-[#25d366] px-4 py-2 text-sm font-semibold text-[#06281c] shadow transition-colors hover:bg-[#1fb857] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <MessageCircle className="h-4 w-4" />
                  Open in WhatsApp
                </a>
              </div>
              <Button variant="outline" onClick={resetAll} className="h-10 w-full">
                <Trash2 />
                Clear / Reset
              </Button>
            </div>
          </Card>

          <Card className="border-dashed">
            <CardContent className="pt-5 text-xs leading-relaxed text-muted-foreground">
              <p className="mb-1 flex items-center gap-1.5 font-semibold text-foreground">
                <Clock3 className="h-3.5 w-3.5" />
                Quick Tip
              </p>
              <p>
                Click any status chip (like{" "}
                <span className="font-medium text-foreground">🔴 Need feedback from</span>) to populate the
                status field, then type the reviewer&apos;s name right after it.
              </p>
              <Separator className="my-3" />
              <p className="tabular-nums">Date auto-fills to {getTodayFormattedDDMMYYYY()} · Asia/Dhaka</p>
            </CardContent>
          </Card>
        </aside>
      </main>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 w-[calc(100vw-2.5rem)] max-w-sm">
          <Card className="border-primary/30 bg-card/95 shadow-xl backdrop-blur">
            <CardContent className="flex items-start gap-3 pt-4">
              <div
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                  toast.tone === "warn" ? "bg-amber-500/15 text-amber-500" : "bg-primary/15 text-primary"
                )}
              >
                {toast.tone === "warn" ? <Clock3 className="h-4 w-4" /> : <Check className="h-4 w-4" />}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold">{toast.title}</p>
                <p className="truncate text-xs text-muted-foreground">{toast.desc}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
