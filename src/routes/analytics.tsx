import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChevronLeft, ChevronRight, Download, Flame, Trophy, Upload } from "lucide-react";
import { PR_LABELS, detectPRs, monthGrid, muscleDistribution, progressSeries, weeklyStreak } from "@/lib/analytics-logic";
import { parseBackup } from "@/lib/persistence";
import { fmtDuration, sessionVolume } from "@/lib/workout-logic";
import { toBackup, useNow, useWorkout } from "@/lib/workout-store";
import type { MuscleGroup } from "@/lib/workout-types";

export const Route = createFileRoute("/analytics")({
  head: () => ({
    meta: [
      { title: "Analytics · Liftlog" },
      { name: "description", content: "Training progress, muscle balance, workout calendar and personal records." },
      { property: "og:title", content: "Analytics · Liftlog" },
      { property: "og:description", content: "Training progress, muscle balance, workout calendar and personal records." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AnalyticsPage,
});

const BLUE = "#2563EB";
const GRID = "#e5e7eb";
const MUTED = "#6b7280";
const MUSCLES: readonly MuscleGroup[] = ["Chest", "Back", "Legs", "Shoulders", "Biceps", "Triceps", "Core", "Full Body"];
const METRICS = [
  { value: "weight", label: "Heaviest Weight" },
  { value: "oneRM", label: "Est. 1RM" },
  { value: "volume", label: "Total Volume" },
] as const;
type MetricKey = (typeof METRICS)[number]["value"];

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const pad = (n: number) => String(n).padStart(2, "0");
/** Local calendar day key, matching the YYYY-MM-DD cells from monthGrid. */
const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function Segmented<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: readonly { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="tablist" aria-label={label} className="flex rounded-xl bg-muted p-1">
      {options.map((o) => (
        <button key={o.value} type="button" role="tab" aria-selected={o.value === value} onClick={() => onChange(o.value)}
          className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-bold transition-colors ${o.value === value ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground"}`}>{o.label}</button>
      ))}
    </div>
  );
}

const axisTick = { fontSize: 11, fill: MUTED };
const tooltipStyle = { borderRadius: 12, border: `1px solid ${GRID}`, fontSize: 12, boxShadow: "none" };

function AnalyticsPage() {
  const { state, dispatch } = useWorkout();
  const now = useNow(60_000);
  const ready = now > 0; // false during SSR / first render, so time-based UI never mismatches

  const h = useMemo(() => [...state.history].sort((a, b) => a.date.localeCompare(b.date)), [state.history]);
  const names = useMemo(() => new Map(state.exercises.map((e) => [e.id, e.name])), [state.exercises]);
  const vols = useMemo(() => h.map(sessionVolume), [h]);
  const total = vols.reduce((a, b) => a + b, 0);
  const streak = ready ? weeklyStreak(h, now) : 0;
  const prsByWorkout = useMemo(() => h.map((w, i) => w.prs ?? detectPRs(h.slice(0, i), w)), [h]);

  /* Progress charts */
  const exerciseOptions = useMemo(() => {
    const ids = new Set(h.flatMap((w) => w.exercises.map((e) => e.exerciseId)));
    return [...ids].map((id) => ({ id, name: names.get(id) ?? id })).sort((a, b) => a.name.localeCompare(b.name, "en"));
  }, [h, names]);
  const [exId, setExId] = useState("");
  const [metric, setMetric] = useState<MetricKey>("weight");
  const selected = exerciseOptions.some((o) => o.id === exId) ? exId : exerciseOptions[0]?.id ?? "";
  const series = useMemo(() => progressSeries(h, selected).map((p) => ({ ...p, label: fmtDate(p.date) })), [h, selected]);
  const metricLabel = METRICS.find((m) => m.value === metric)?.label ?? "";

  /* Muscle distribution */
  const [days, setDays] = useState<7 | 30>(7);
  const dist = useMemo(() => (ready ? muscleDistribution(h, state.exercises, now, days, MUSCLES) : []), [ready, h, state.exercises, now, days]);
  const hasDist = dist.some((d) => d.sets > 0);

  /* Calendar */
  const [cursor, setCursor] = useState<{ y: number; m: number } | null>(null);
  const nowDate = ready ? new Date(now) : null;
  const view = cursor ?? (nowDate ? { y: nowDate.getFullYear(), m: nowDate.getMonth() } : null);
  const today = nowDate ? dayKey(nowDate) : "";
  const activeDays = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const w of h) { const k = dayKey(new Date(w.date)); m.set(k, [...(m.get(k) ?? []), w.title]); }
    return m;
  }, [h]);
  const cells = view ? monthGrid(view.y, view.m) : [];
  const monthCount = cells.filter((c) => c && activeDays.has(c)).length;
  const shiftMonth = (d: number) => { if (!view) return; const dt = new Date(view.y, view.m + d, 1); setCursor({ y: dt.getFullYear(), m: dt.getMonth() }); };
  const monthLabel = view ? new Date(Date.UTC(view.y, view.m, 1)).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }) : "";

  /* Backup */
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(toBackup(state), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `liftlog-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus({ ok: true, text: "Backup downloaded." });
  };
  const importBackup = async (file: File | undefined) => {
    if (!file) return;
    try {
      const backup = parseBackup(await file.text());
      if (!backup) { setStatus({ ok: false, text: "That file isn't a valid Liftlog backup." }); return; }
      if (!window.confirm(`Import ${backup.history.length} workouts and ${backup.routines.length} routines? This replaces all current data.`)) return;
      dispatch({ type: "importBackup", backup, at: Date.now() });
      setStatus({ ok: true, text: "Backup imported." });
    } catch {
      setStatus({ ok: false, text: "Couldn't read that file." });
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const recent = h.slice(-12);
  const recentMax = Math.max(1, ...recent.map(sessionVolume));

  return (
    <div className="space-y-4 px-4 pt-5">
      <h1 className="text-2xl font-extrabold">Analytics</h1>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl bg-card p-3"><p className="text-[11px] font-semibold uppercase text-muted-foreground">Workouts</p><p className="text-2xl font-bold tabular-nums">{h.length}</p></div>
        <div className="rounded-2xl bg-card p-3">
          <p className="text-[11px] font-semibold uppercase text-muted-foreground">Week streak</p>
          <p className="flex items-center gap-1 text-2xl font-bold tabular-nums"><Flame className="size-5 text-primary" aria-hidden />{ready ? streak : "–"}</p>
        </div>
        <div className="rounded-2xl bg-card p-3"><p className="text-[11px] font-semibold uppercase text-muted-foreground">Volume</p><p className="text-2xl font-bold tabular-nums">{total >= 10000 ? `${Math.round(total / 1000)}t` : `${total.toLocaleString("en-US")}`}</p><p className="text-[11px] text-muted-foreground">{total >= 10000 ? "tonnes" : "kg"}</p></div>
      </div>

      {h.length === 0 && (
        <div className="rounded-2xl bg-card p-8 text-center">
          <p className="font-bold">No workouts yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Finish a workout and your progress shows up here.</p>
        </div>
      )}

      {/* Progress */}
      {h.length > 0 && (
        <section className="rounded-2xl bg-card p-4" aria-labelledby="progress-h">
          <h2 id="progress-h" className="font-bold">Exercise Progress</h2>
          <select aria-label="Exercise" value={selected} onChange={(e) => setExId(e.target.value)}
            className="mt-3 h-10 w-full rounded-xl bg-muted px-3 text-sm font-semibold outline-hidden focus:ring-2 focus:ring-primary">
            {exerciseOptions.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
          <div className="mt-3"><Segmented label="Metric" value={metric} options={METRICS} onChange={setMetric} /></div>
          <div className="mt-4 h-[220px]">
            {!ready ? <div className="h-full animate-pulse rounded-xl bg-muted" /> : series.length === 0 ? (
              <p className="grid h-full place-items-center text-sm text-muted-foreground">No logged sets for this exercise yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={series} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke={GRID} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} />
                  <YAxis tick={axisTick} tickLine={false} axisLine={false} width={44} domain={["auto", "auto"]} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${Number(v).toLocaleString("en-US")} kg`, metricLabel]} />
                  <Line type="monotone" dataKey={metric} stroke={BLUE} strokeWidth={2.5} dot={{ r: 4, fill: BLUE, strokeWidth: 0 }} activeDot={{ r: 6 }} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      )}

      {/* Volume per workout */}
      {recent.length > 0 && (
        <section className="rounded-2xl bg-card p-4">
          <h2 className="font-bold">Volume per Workout</h2>
          <div className="mt-4 flex h-40 items-end gap-2">
            {recent.map((w) => {
              const v = sessionVolume(w);
              return (
                <div key={w.id} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                  <div className="w-full rounded-t-md bg-primary" style={{ height: `${(v / recentMax) * 100}%` }} title={`${v.toLocaleString("en-US")} kg`} />
                  <span className="text-[10px] text-muted-foreground">{fmtDate(w.date)}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Muscle distribution */}
      <section className="rounded-2xl bg-card p-4" aria-labelledby="muscle-h">
        <div className="flex items-center justify-between gap-3">
          <h2 id="muscle-h" className="font-bold">Muscle Distribution</h2>
          <div className="w-40">
            <Segmented label="Time range" value={days} onChange={setDays} options={[{ value: 7 as const, label: "7 days" }, { value: 30 as const, label: "30 days" }]} />
          </div>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">Working sets per muscle group. Warm-ups are not counted.</p>
        <div className="mt-3" style={{ height: MUSCLES.length * 30 + 24 }}>
          {!ready ? <div className="h-full animate-pulse rounded-xl bg-muted" /> : !hasDist ? (
            <p className="grid h-full place-items-center text-sm text-muted-foreground">No working sets in the last {days} days.</p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dist} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
                <CartesianGrid stroke={GRID} strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={axisTick} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="muscle" tick={axisTick} tickLine={false} axisLine={false} width={78} />
                <Tooltip cursor={{ fill: "#f3f4f6" }} contentStyle={tooltipStyle} formatter={(v) => [`${v} sets`, "Working sets"]} />
                <Bar dataKey="sets" fill={BLUE} radius={[0, 6, 6, 0]} barSize={14} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      {/* Calendar */}
      <section className="rounded-2xl bg-card p-4" aria-labelledby="cal-h">
        <div className="flex items-center justify-between">
          <h2 id="cal-h" className="font-bold">Calendar</h2>
          <div className="flex items-center gap-1">
            <button type="button" aria-label="Previous month" onClick={() => shiftMonth(-1)} className="grid size-9 place-items-center rounded-lg hover:bg-muted"><ChevronLeft className="size-5" /></button>
            <span className="min-w-32 text-center text-sm font-semibold">{monthLabel || "\u00a0"}</span>
            <button type="button" aria-label="Next month" onClick={() => shiftMonth(1)} className="grid size-9 place-items-center rounded-lg hover:bg-muted"><ChevronRight className="size-5" /></button>
          </div>
        </div>
        {!view ? <div className="mt-3 h-64 animate-pulse rounded-xl bg-muted" /> : (
          <>
            <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-muted-foreground" aria-hidden>
              {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i}>{d}</span>)}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {cells.map((c, i) => {
                if (!c) return <div key={i} />;
                const titles = activeDays.get(c);
                const isToday = c === today;
                return (
                  <div key={c} title={titles?.join(", ")} aria-label={titles ? `${c}: ${titles.join(", ")}` : c}
                    className={`grid aspect-square place-items-center rounded-full text-sm tabular-nums ${titles ? "bg-primary font-bold text-primary-foreground" : "text-foreground"} ${isToday ? "ring-2 ring-primary ring-offset-2 ring-offset-card" : ""}`}>
                    {Number(c.slice(8))}
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">{monthCount} {monthCount === 1 ? "day" : "days"} trained this month</p>
          </>
        )}
      </section>

      {/* Backup */}
      <section className="rounded-2xl bg-card p-4" aria-labelledby="backup-h">
        <h2 id="backup-h" className="font-bold">Backup</h2>
        <p className="mt-1 text-xs text-muted-foreground">Your data lives in this browser. Export a copy to keep it safe or move it to another device.</p>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <button type="button" onClick={exportBackup} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-bold text-primary-foreground"><Download className="size-4" />Export Backup (JSON)</button>
          <button type="button" onClick={() => fileRef.current?.click()} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-muted text-sm font-bold"><Upload className="size-4" />Import Backup</button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" aria-label="Choose backup file" onChange={(e) => void importBackup(e.target.files?.[0])} />
        {status && <p role="status" className={`mt-3 text-sm font-semibold ${status.ok ? "text-primary" : "text-failure"}`}>{status.text}</p>}
      </section>

      {/* History */}
      {h.length > 0 && (
        <>
          <h2 className="pt-1 font-bold">History</h2>
          <ul className="space-y-3 pb-2">
            {h.map((w, i) => ({ w, prs: prsByWorkout[i] ?? [] })).reverse().map(({ w, prs }) => (
              <li key={w.id} className="rounded-2xl bg-card p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-bold">{w.title}</p>
                  <p className="text-sm text-muted-foreground">{fmtDate(w.date)}</p>
                </div>
                <p className="text-sm text-muted-foreground">{fmtDuration(w.durationSec)} · {sessionVolume(w).toLocaleString("en-US")} kg</p>
                {prs.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Personal records">
                    {prs.flatMap((p) => p.kinds.map((k) => (
                      <span key={`${p.exerciseId}-${k}`} className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                        <Trophy className="size-3" aria-hidden />{names.get(p.exerciseId) ?? "Exercise"} · {PR_LABELS[k]}
                      </span>
                    )))}
                  </div>
                )}
                <ul className="mt-2 text-sm">
                  {w.exercises.map((e) => {
                    const first = e.sets[0];
                    if (!first) return null;
                    const best = e.sets.reduce((a, s) => (s.weight > a.weight ? s : a), first);
                    return <li key={e.exerciseId}>{e.sets.length} × {names.get(e.exerciseId) ?? "Exercise"} <span className="text-muted-foreground">· best {best.weight}kg × {best.reps}</span></li>;
                  })}
                </ul>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
