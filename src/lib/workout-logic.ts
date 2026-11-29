import type { ActiveWorkout, CompletedWorkout, LoggedSet } from "./workout-types";

export const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25] as const;
export const BAR_WEIGHT = 20;

/** Plates per side for a target total weight on a 20kg bar. */
export function platesPerSide(total: number): { plates: number[]; remainder: number } {
  let side = Math.max(0, (total - BAR_WEIGHT) / 2);
  const plates: number[] = [];
  for (const p of PLATES) {
    while (side + 1e-9 >= p) {
      plates.push(p);
      side -= p;
    }
  }
  return { plates, remainder: Math.round(side * 2 * 100) / 100 };
}

export function workoutTotals(w: ActiveWorkout) {
  let volume = 0;
  let sets = 0;
  for (const ex of w.exercises)
    for (const s of ex.sets)
      if (s.completed) {
        sets++;
        volume += (s.weight ?? 0) * (s.reps ?? 0);
      }
  return { volume, sets };
}

/** Sets from the most recent session containing this exercise. */
export function previousSets(history: CompletedWorkout[], exerciseId: string): LoggedSet[] {
  for (let i = history.length - 1; i >= 0; i--) {
    const ex = history[i]?.exercises.find((e) => e.exerciseId === exerciseId);
    if (ex) return ex.sets;
  }
  return [];
}

export function sessionVolume(w: CompletedWorkout) {
  return w.exercises.reduce((a, e) => a + e.sets.reduce((b, s) => b + s.weight * s.reps, 0), 0);
}

/** Total load for one set: weight (kg) x reps. */
export function setTotal(s: { weight: number | null; reps: number | null }): number {
  return (s.weight ?? 0) * (s.reps ?? 0);
}

export const REST_OPTIONS = [60, 90, 120, 180];

export const fmtDuration = (sec: number) => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const mm = String(m).padStart(h ? 2 : 1, "0");
  return `${h ? h + ":" : ""}${mm}:${String(s).padStart(2, "0")}`;
};
