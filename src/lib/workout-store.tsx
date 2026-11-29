import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from "react";
import { DEFAULT_FOLDER_ID, FOLDERS, HISTORY, ROUTINES } from "./mock-data";
import { EXERCISE_LIBRARY } from "./exercise-library";
import { detectPRs } from "./analytics-logic";
import { STORAGE_KEY, parseBackup, type Backup } from "./persistence";
import type { ActiveWorkout, CompletedWorkout, Exercise, Folder, Routine, WorkoutExercise, WorkoutSet } from "./workout-types";

// Saved to localStorage after hydration; every action maps to a future database write.
let idSeq = 0;
const uid = (p: string) => `${p}${++idSeq}`;

const newSet = (patch: Partial<WorkoutSet> = {}): WorkoutSet => ({
  id: uid("s"), type: "normal", weight: null, reps: null, completed: false, ...patch,
});

function fromRoutine(r: Routine, history: CompletedWorkout[]): ActiveWorkout {
  const groups = new Map<string, string>();
  return {
    title: r.name,
    startedAt: 0,
    exercises: r.exercises.map((re) => {
      let supersetId: string | null = null;
      if (re.supersetGroup) {
        supersetId = groups.get(re.supersetGroup) ?? uid("ss");
        groups.set(re.supersetGroup, supersetId);
      }
      const prev = [...history].reverse().find((h) => h.exercises.some((e) => e.exerciseId === re.exerciseId))
        ?.exercises.find((e) => e.exerciseId === re.exerciseId)?.sets ?? [];
      return {
        id: uid("e"), exerciseId: re.exerciseId, notes: re.exerciseId === "bench" ? "Grip: 1 finger from ring" : "",
        restSeconds: re.restSeconds, supersetId,
        sets: Array.from({ length: Math.max(1, re.sets) }, (_, i) => {
          const p = prev[i] ?? prev[prev.length - 1];
          return newSet({ type: prev[i]?.type ?? "normal", weight: p?.weight ?? null, reps: p?.reps ?? null });
        }),
      };
    }),
  };
}

export interface RestTimer { endsAt: number; total: number }
export interface State {
  active: ActiveWorkout; history: CompletedWorkout[]; rest: RestTimer | null; exercises: Exercise[];
  routines: Routine[]; folders: Folder[]; hydrated: boolean;
}

type Action =
  | { type: "start"; at: number }
  | { type: "title"; title: string }
  | { type: "startRoutine"; routine: Routine; at: number }
  | { type: "startEmpty"; at: number }
  | { type: "addExercise"; exerciseId: string }
  | { type: "createExercise"; exercise: Exercise }
  | { type: "removeExercise"; exId: string }
  | { type: "patchExercise"; exId: string; patch: Partial<Pick<WorkoutExercise, "notes" | "restSeconds">> }
  | { type: "toggleSuperset"; exId: string }
  | { type: "addSet"; exId: string }
  | { type: "removeSet"; exId: string; setId: string }
  | { type: "patchSet"; exId: string; setId: string; patch: Partial<WorkoutSet> }
  | { type: "toggleComplete"; exId: string; setId: string; now: number }
  | { type: "restAdjust"; delta: number }
  | { type: "restSkip" }
  | { type: "finish"; now: number }
  | { type: "hydrate"; backup: Backup | null; at: number }
  | { type: "importBackup"; backup: Backup; at: number }
  | { type: "saveRoutine"; routine: Routine }
  | { type: "deleteRoutine"; id: string }
  | { type: "saveFolder"; folder: Folder }
  | { type: "deleteFolder"; id: string };

const withLibrary = (custom: Exercise[]) =>
  [...EXERCISE_LIBRARY, ...custom.filter((c) => !EXERCISE_LIBRARY.some((e) => e.id === c.id))].sort((x, y) => x.name.localeCompare(y.name, "en"));

function applyBackup(s: State, b: Backup, at: number): State {
  // Keep ids unique after reload: continue past every id in the saved data.
  const nums = JSON.stringify(b).match(/"id":"[a-z]+(\d+)"/g)?.map((m) => Number(m.replace(/\D/g, ""))) ?? [];
  idSeq = Math.max(idSeq, ...nums);
  const active = b.active ?? { title: "Quick Workout", startedAt: at, exercises: [] };
  return {
    ...s, hydrated: true, rest: null, exercises: withLibrary(b.customExercises), routines: b.routines, folders: b.folders, history: b.history,
    active: { ...active, startedAt: active.startedAt || at },
  };
}

export function toBackup(s: State): Backup {
  return { version: 1, customExercises: s.exercises.filter((e) => e.custom), routines: s.routines, folders: s.folders, history: s.history, active: s.active };
}

const mapEx = (s: State, exId: string, f: (e: WorkoutExercise) => WorkoutExercise): State => ({
  ...s, active: { ...s.active, exercises: s.active.exercises.map((e) => (e.id === exId ? f(e) : e)) },
});

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case "start": return s.active.startedAt ? s : { ...s, active: { ...s.active, startedAt: a.at } };
    case "title": return { ...s, active: { ...s.active, title: a.title } };
    case "startRoutine": return { ...s, rest: null, active: { ...fromRoutine(a.routine, s.history), startedAt: a.at } };
    case "startEmpty": return { ...s, rest: null, active: { title: "Quick Workout", startedAt: a.at, exercises: [] } };
    case "createExercise": return { ...s, exercises: [...s.exercises, a.exercise].sort((x, y) => x.name.localeCompare(y.name, "en")) };
    case "addExercise": {
      const definition = s.exercises.find(e => e.id === a.exerciseId);
      if (!definition) return s;
      return { ...s, active: { ...s.active, exercises: [...s.active.exercises, {
        id: uid("e"), exerciseId: a.exerciseId, notes: "", restSeconds: definition.defaultRestSeconds, supersetId: null, sets: [newSet(), newSet(), newSet()],
      }] } };
    }
    case "removeExercise": return { ...s, active: { ...s.active, exercises: s.active.exercises.filter((e) => e.id !== a.exId) } };
    case "patchExercise": return mapEx(s, a.exId, (e) => ({ ...e, ...a.patch }));
    case "toggleSuperset": {
      const list = s.active.exercises;
      const i = list.findIndex((e) => e.id === a.exId);
      const cur = list[i]; const next = list[i + 1];
      if (!cur || !next) return s;
      const linked = cur.supersetId && cur.supersetId === next.supersetId;
      const id = cur.supersetId ?? next.supersetId ?? uid("ss");
      const exercises = list.map((e, j) => {
        if (linked && j === i + 1) return { ...e, supersetId: null };
        if (!linked && (j === i || j === i + 1)) return { ...e, supersetId: id };
        return e;
      });
      // Drop groups that now hold a single exercise.
      const counts = new Map<string, number>();
      exercises.forEach((e) => e.supersetId && counts.set(e.supersetId, (counts.get(e.supersetId) ?? 0) + 1));
      return { ...s, active: { ...s.active, exercises: exercises.map((e) => e.supersetId && (counts.get(e.supersetId) ?? 0) < 2 ? { ...e, supersetId: null } : e) } };
    }
    case "addSet": return mapEx(s, a.exId, (e) => {
      const last = e.sets[e.sets.length - 1];
      return { ...e, sets: [...e.sets, newSet({ weight: last?.weight ?? null, reps: last?.reps ?? null })] };
    });
    case "removeSet": return mapEx(s, a.exId, (e) => ({ ...e, sets: e.sets.filter((x) => x.id !== a.setId) }));
    case "patchSet": return mapEx(s, a.exId, (e) => ({ ...e, sets: e.sets.map((x) => (x.id === a.setId ? { ...x, ...a.patch } : x)) }));
    case "toggleComplete": {
      const ex = s.active.exercises.find((e) => e.id === a.exId);
      const set = ex?.sets.find((x) => x.id === a.setId);
      if (!ex || !set) return s;
      const completing = !set.completed;
      const next = mapEx(s, a.exId, (e) => ({ ...e, sets: e.sets.map((x) => (x.id === a.setId ? { ...x, completed: completing } : x)) }));
      return completing ? { ...next, rest: { endsAt: a.now + ex.restSeconds * 1000, total: ex.restSeconds } } : next;
    }
    case "restAdjust":
      if (!s.rest) return s;
      return { ...s, rest: { endsAt: s.rest.endsAt + a.delta * 1000, total: Math.max(15, s.rest.total + a.delta) } };
    case "restSkip": return { ...s, rest: null };
    case "finish": {
      const done: CompletedWorkout = {
        id: uid("h"), title: s.active.title || "Workout", date: new Date(a.now).toISOString(),
        durationSec: s.active.startedAt ? Math.round((a.now - s.active.startedAt) / 1000) : 0,
        exercises: s.active.exercises
          .map((e) => ({ exerciseId: e.exerciseId, sets: e.sets.filter((x) => x.completed).map((x) => ({ type: x.type, weight: x.weight ?? 0, reps: x.reps ?? 0 })) }))
          .filter((e) => e.sets.length),
      };
      const prs = detectPRs(s.history, done);
      if (prs.length) done.prs = prs;
      return { ...s, history: done.exercises.length ? [...s.history, done] : s.history, rest: null, active: { title: "Quick Workout", startedAt: a.now, exercises: [] } };
    }
    case "hydrate":
      if (a.backup) return applyBackup(s, a.backup, a.at);
      return { ...s, hydrated: true, active: s.active.startedAt ? s.active : { ...s.active, startedAt: a.at } };
    case "importBackup": return applyBackup(s, a.backup, a.at);
    case "saveRoutine": {
      const exists = s.routines.some((r) => r.id === a.routine.id);
      return { ...s, routines: exists ? s.routines.map((r) => (r.id === a.routine.id ? a.routine : r)) : [...s.routines, a.routine] };
    }
    case "deleteRoutine": return { ...s, routines: s.routines.filter((r) => r.id !== a.id) };
    case "saveFolder": {
      const exists = s.folders.some((f) => f.id === a.folder.id);
      return { ...s, folders: exists ? s.folders.map((f) => (f.id === a.folder.id ? a.folder : f)) : [...s.folders, a.folder] };
    }
    case "deleteFolder":
      if (a.id === DEFAULT_FOLDER_ID) return s;
      return { ...s, folders: s.folders.filter((f) => f.id !== a.id), routines: s.routines.map((r) => (r.folderId === a.id ? { ...r, folderId: DEFAULT_FOLDER_ID } : r)) };
  }
}

export const newId = (prefix: string) => uid(prefix);

const Ctx = createContext<{ state: State; dispatch: (a: Action) => void } | null>(null);

export function WorkoutProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => ({
    exercises: EXERCISE_LIBRARY, history: HISTORY, rest: null, routines: ROUTINES, folders: FOLDERS, hydrated: false,
    active: ROUTINES[0] ? fromRoutine(ROUTINES[0], HISTORY) : { title: "Quick Workout", startedAt: 0, exercises: [] },
  }));
  useEffect(() => {
    let saved: Backup | null = null;
    try { const raw = localStorage.getItem(STORAGE_KEY); saved = raw ? parseBackup(raw) : null; } catch { saved = null; }
    dispatch({ type: "hydrate", backup: saved, at: Date.now() });
  }, []);
  useEffect(() => {
    if (!state.hydrated) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(toBackup(state))); } catch { /* storage full or blocked */ }
  }, [state]);
  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useWorkout() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useWorkout must be used inside WorkoutProvider");
  return c;
}

export function useNow(intervalMs = 1000) {
  const [now, tick] = useReducer(() => Date.now(), 0);
  useEffect(() => { tick(); const t = setInterval(tick, intervalMs); return () => clearInterval(t); }, [intervalMs]);
  return now;
}
