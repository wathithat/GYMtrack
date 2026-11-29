import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Play } from "lucide-react";
import { exerciseById, ROUTINES } from "@/lib/mock-data";
import { useWorkout } from "@/lib/workout-store";

export const Route = createFileRoute("/routines")({
  head: () => ({
    meta: [
      { title: "Routines · Liftlog" },
      { name: "description", content: "Start a saved workout routine." },
      { property: "og:title", content: "Routines · Liftlog" },
      { property: "og:description", content: "Start a saved workout routine." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RoutinesPage,
});

function RoutinesPage() {
  const { dispatch } = useWorkout();
  const navigate = useNavigate();
  return (
    <div className="px-4 pt-5">
      <h1 className="text-2xl font-extrabold">Routines</h1>
      <button onClick={() => { dispatch({ type: "startEmpty", at: Date.now() }); navigate({ to: "/" }); }}
        className="mt-4 w-full rounded-2xl bg-muted py-3 font-semibold">Start Empty Workout</button>
      <ul className="mt-4 space-y-3">
        {ROUTINES.map((r) => (
          <li key={r.id} className="rounded-2xl bg-card p-4">
            <h2 className="text-lg font-bold">{r.name}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{r.exercises.map((e) => exerciseById(e.exerciseId)?.name).join(", ")}</p>
            <button onClick={() => { dispatch({ type: "startRoutine", routine: r, at: Date.now() }); navigate({ to: "/" }); }}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-2.5 font-bold text-primary-foreground"><Play className="size-4" />Start Routine</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
