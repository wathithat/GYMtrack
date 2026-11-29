import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Calculator, Plus } from "lucide-react";
import { useState } from "react";
import { ExerciseCard } from "@/components/workout/ExerciseCard";
import { PlateCalculator } from "@/components/workout/PlateCalculator";
import { ExerciseSelector } from "@/components/exercises/ExerciseSelector";
import { Button } from "@/components/ui/button";
import { fmtDuration, workoutTotals } from "@/lib/workout-logic";
import { useNow, useWorkout } from "@/lib/workout-store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Active Workout · Liftlog" },
      { name: "description", content: "Log sets, reps, total volume and rest times for your current workout." },
      { property: "og:title", content: "Active Workout · Liftlog" },
      { property: "og:description", content: "Log sets, reps, total volume and rest times for your current workout." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WorkoutPage,
});

const SUPERSET_COLORS = ["var(--superset-1)", "var(--superset-2)", "var(--superset-3)"];

function WorkoutPage() {
  const { state, dispatch } = useWorkout();
  const navigate = useNavigate();
  const now = useNow();
  const [calc, setCalc] = useState(false);
  const [selector, setSelector] = useState(false);
  const w = state.active;
  const { volume, sets } = workoutTotals(w);
  const elapsed = w.startedAt && now ? Math.max(0, Math.floor((now - w.startedAt) / 1000)) : 0;
  const groupIds = [...new Set(w.exercises.map((e) => e.supersetId).filter(Boolean))];

  return (
    <div className="pb-4">
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 px-4 pb-3 pt-3 backdrop-blur">
        <div className="flex items-center gap-2">
          <input aria-label="Workout title" value={w.title} onChange={(e) => dispatch({ type: "title", title: e.target.value })}
            className="min-w-0 flex-1 rounded-lg bg-transparent py-1 text-xl font-extrabold outline-hidden focus:bg-muted" />
          <button aria-label="Open plate calculator" onClick={() => setCalc(true)} className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-foreground"><Calculator className="size-5" /></button>
          <button onClick={() => { dispatch({ type: "finish", now: Date.now() }); navigate({ to: "/analytics" }); }}
            className="shrink-0 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-[var(--shadow-primary)]">Finish</button>
        </div>
        <dl className="mt-2 grid grid-cols-3 gap-2 text-center">
          {[["Duration", fmtDuration(elapsed)], ["Volume", `${volume.toLocaleString("en-US")} kg`], ["Sets", String(sets)]].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-muted py-1.5">
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{k}</dt>
              <dd className={`text-base font-bold tabular-nums ${k === "Duration" ? "text-primary" : ""}`}>{v}</dd>
            </div>
          ))}
        </dl>
      </header>

      <div className="space-y-3 px-3 pt-3">
        {w.exercises.length === 0 && (
          <div className="rounded-2xl bg-card p-8 text-center">
            <p className="font-bold">No exercises yet</p>
            <p className="mt-1 text-sm text-muted-foreground">Add an exercise or start a routine.</p>
          </div>
        )}
        {w.exercises.map((ex, i) => {
          const next = w.exercises[i + 1];
          const gi = ex.supersetId ? groupIds.indexOf(ex.supersetId) : -1;
          return (
            <ExerciseCard key={ex.id} ex={ex} hasNext={!!next}
              linkedToNext={!!ex.supersetId && ex.supersetId === next?.supersetId}
              supersetColor={gi >= 0 ? SUPERSET_COLORS[gi % SUPERSET_COLORS.length] ?? null : null} />
          );
        })}
        <Button className="h-12 w-full font-bold" onClick={() => setSelector(true)}><Plus />Add Exercise</Button>
        <button onClick={() => dispatch({ type: "startEmpty", at: Date.now() })} className="w-full rounded-2xl bg-muted py-3 text-sm font-semibold text-failure">Discard Workout</button>
      </div>
      {calc && <PlateCalculator initial={0} onClose={() => setCalc(false)} />}
      {selector && <ExerciseSelector onClose={() => setSelector(false)} />}
    </div>
  );
}
