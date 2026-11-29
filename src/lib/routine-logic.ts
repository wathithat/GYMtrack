import type { RoutineExercise } from "./workout-types";

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  if (item !== undefined) next.splice(to, 0, item);
  return next;
}

/** Drop superset groups that hold fewer than two adjacent exercises. */
export function normalizeSupersets(list: RoutineExercise[]): RoutineExercise[] {
  return list.map((e, i) => {
    if (!e.supersetGroup) return e;
    const linked = list[i - 1]?.supersetGroup === e.supersetGroup || list[i + 1]?.supersetGroup === e.supersetGroup;
    if (linked) return e;
    const { supersetGroup: _drop, ...rest } = e;
    return rest;
  });
}

/** Link exercise i with the one below; joins an existing group if either has one. */
export function linkWithBelow(list: RoutineExercise[], i: number, newGroup: string): RoutineExercise[] {
  const cur = list[i]; const next = list[i + 1];
  if (!cur || !next) return list;
  const group = cur.supersetGroup ?? next.supersetGroup ?? newGroup;
  const old = next.supersetGroup;
  return list.map((e, j) => (j === i || j === i + 1 || (old && e.supersetGroup === old) ? { ...e, supersetGroup: group } : e));
}

/** Break the link between exercise i and the one below. */
export function unlinkBelow(list: RoutineExercise[], i: number, newGroup: string): RoutineExercise[] {
  const cur = list[i];
  if (!cur?.supersetGroup || list[i + 1]?.supersetGroup !== cur.supersetGroup) return list;
  const group = cur.supersetGroup;
  return normalizeSupersets(list.map((e, j) => (j > i && e.supersetGroup === group ? { ...e, supersetGroup: newGroup } : e)));
}

export function validateRoutine(name: string, exercises: RoutineExercise[]): string | null {
  if (!name.trim()) return "Enter a routine name.";
  if (!exercises.length) return "Add at least one exercise.";
  for (const e of exercises) {
    if (!Number.isInteger(e.sets) || e.sets < 1 || e.sets > 20) return "Sets must be a whole number from 1 to 20.";
    if (!Number.isInteger(e.repMin) || !Number.isInteger(e.repMax) || e.repMin < 1 || e.repMax > 100) return "Reps must be whole numbers from 1 to 100.";
    if (e.repMin > e.repMax) return "Minimum reps cannot be higher than maximum reps.";
  }
  return null;
}
