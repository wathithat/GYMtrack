import { createFileRoute } from "@tanstack/react-router";
import { fmtDuration, sessionVolume } from "@/lib/workout-logic";
import { useWorkout } from "@/lib/workout-store";

export const Route = createFileRoute("/analytics")({
  head: () => ({
    meta: [
      { title: "Analytics · Liftlog" },
      { name: "description", content: "Training volume and workout history." },
      { property: "og:title", content: "Analytics · Liftlog" },
      { property: "og:description", content: "Training volume and workout history." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AnalyticsPage,
});

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

function AnalyticsPage() {
  const { state } = useWorkout();
  const h = state.history;
  const vols = h.map(sessionVolume);
  const max = Math.max(1, ...vols);
  const total = vols.reduce((a, b) => a + b, 0);
  return (
    <div className="px-4 pt-5">
      <h1 className="text-2xl font-extrabold">Analytics</h1>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-card p-4"><p className="text-xs font-semibold uppercase text-muted-foreground">Workouts</p><p className="text-2xl font-bold">{h.length}</p></div>
        <div className="rounded-2xl bg-card p-4"><p className="text-xs font-semibold uppercase text-muted-foreground">Total Volume</p><p className="text-2xl font-bold">{total.toLocaleString("en-US")} kg</p></div>
      </div>
      <section className="mt-4 rounded-2xl bg-card p-4">
        <h2 className="font-bold">Volume per Workout</h2>
        <div className="mt-4 flex h-40 items-end gap-2">
          {h.map((w, i) => (
            <div key={w.id} className="flex flex-1 flex-col items-center gap-1">
              <div className="w-full rounded-t-md bg-primary" style={{ height: `${((vols[i] ?? 0) / max) * 100}%` }} title={`${vols[i]} kg`} />
              <span className="text-[10px] text-muted-foreground">{fmtDate(w.date)}</span>
            </div>
          ))}
        </div>
      </section>
      <h2 className="mt-5 font-bold">History</h2>
      <ul className="mt-2 space-y-3">
        {[...h].reverse().map((w) => (
          <li key={w.id} className="rounded-2xl bg-card p-4">
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-bold">{w.title}</p>
              <p className="text-sm text-muted-foreground">{fmtDate(w.date)}</p>
            </div>
            <p className="text-sm text-muted-foreground">{fmtDuration(w.durationSec)} · {sessionVolume(w).toLocaleString("en-US")} kg</p>
            <ul className="mt-2 text-sm">
              {w.exercises.map((e) => {
                const first = e.sets[0];
                if (!first) return null;
                const best = e.sets.reduce((a, s) => (s.weight > a.weight ? s : a), first);
                return <li key={e.exerciseId}>{e.sets.length} × {state.exercises.find(x => x.id === e.exerciseId)?.name} <span className="text-muted-foreground">· best {best.weight}kg x {best.reps}</span></li>;
              })}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}
