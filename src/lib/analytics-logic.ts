import { estimatedOneRepMax, exerciseRecords } from "./exercise-logic";
import type { CompletedWorkout, Exercise, MuscleGroup, PRKind } from "./workout-types";

const DAY = 86_400_000;

/** New records in `done` compared with all earlier history. First-ever sessions set no PR. */
export function detectPRs(history: CompletedWorkout[], done: CompletedWorkout) {
  const prs: { exerciseId: string; kinds: PRKind[] }[] = [];
  for (const ex of done.exercises) {
    const before = exerciseRecords(history, ex.exerciseId);
    const now = exerciseRecords([done], ex.exerciseId);
    if (!before || !now) continue;
    const kinds: PRKind[] = [];
    if (now.heaviestWeight > before.heaviestWeight) kinds.push("weight");
    if (now.best1RM > before.best1RM + 1e-9) kinds.push("1rm");
    if (now.bestSetVolume > before.bestSetVolume) kinds.push("volume");
    if (kinds.length) prs.push({ exerciseId: ex.exerciseId, kinds });
  }
  return prs;
}

export const PR_LABELS: Record<PRKind, string> = { weight: "Heaviest Weight", "1rm": "Best 1RM", volume: "Best Set Volume" };

/** Monday-based week number (UTC). */
const weekOf = (ms: number) => Math.floor((Math.floor(ms / DAY) + 3) / 7);

/** Consecutive weeks with at least one workout, ending this week (or last week if none yet this week). */
export function weeklyStreak(history: CompletedWorkout[], now: number) {
  const weeks = new Set(history.map((w) => weekOf(Date.parse(w.date))));
  let week = weekOf(now);
  if (!weeks.has(week)) week--;
  let streak = 0;
  while (weeks.has(week)) { streak++; week--; }
  return streak;
}

/** Working (non-warm-up) sets per muscle group in the last `days` days. */
export function muscleDistribution(history: CompletedWorkout[], exercises: Exercise[], now: number, days: number, groups: readonly MuscleGroup[]) {
  const counts = new Map<MuscleGroup, number>(groups.map((g) => [g, 0]));
  const from = now - days * DAY;
  for (const w of history) {
    const t = Date.parse(w.date);
    if (t < from || t > now) continue;
    for (const e of w.exercises) {
      const group = exercises.find((x) => x.id === e.exerciseId)?.muscleGroup;
      if (!group) continue;
      counts.set(group, (counts.get(group) ?? 0) + e.sets.filter((s) => s.type !== "warmup").length);
    }
  }
  return groups.map((muscle) => ({ muscle, sets: counts.get(muscle) ?? 0 }));
}

/** One point per session: heaviest weight, best estimated 1RM, total volume for this exercise. */
export function progressSeries(history: CompletedWorkout[], exerciseId: string) {
  return [...history].sort((a, b) => a.date.localeCompare(b.date)).flatMap((w) => {
    const sets = w.exercises.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets).filter((s) => s.reps > 0);
    if (!sets.length) return [];
    return [{
      date: w.date,
      weight: Math.max(...sets.map((s) => s.weight)),
      oneRM: Math.round(Math.max(...sets.map((s) => estimatedOneRepMax(s.weight, s.reps))) * 10) / 10,
      volume: sets.reduce((a, s) => a + s.weight * s.reps, 0),
    }];
  });
}

/** Monday-first month grid (UTC): null for padding cells. */
export function monthGrid(year: number, month: number) {
  const first = new Date(Date.UTC(year, month, 1));
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const pad = (first.getUTCDay() + 6) % 7;
  const cells: (string | null)[] = Array.from({ length: pad }, () => null);
  for (let d = 1; d <= days; d++) cells.push(`${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
  return cells;
}
