import { z } from "zod";
import type { ActiveWorkout, CompletedWorkout, Exercise, Folder, Routine } from "./workout-types";

export const STORAGE_KEY = "liftlog:v1";

export interface Backup {
  version: 1;
  customExercises: Exercise[];
  routines: Routine[];
  folders: Folder[];
  history: CompletedWorkout[];
  active?: ActiveWorkout;
}

const setType = z.enum(["normal", "warmup", "drop", "failure"]);
const exercise = z.object({
  id: z.string(), name: z.string(), muscle: z.string(),
  muscleGroup: z.enum(["Chest", "Back", "Legs", "Shoulders", "Biceps", "Triceps", "Core", "Full Body"]),
  secondaryMuscles: z.array(z.string()), equipment: z.enum(["Barbell", "Dumbbell", "Machine", "Cable", "Bodyweight"]),
  instructions: z.array(z.string()), defaultRestSeconds: z.number(), custom: z.boolean().optional(),
});
const routine = z.object({
  id: z.string(), name: z.string(), folderId: z.string(),
  exercises: z.array(z.object({ exerciseId: z.string(), sets: z.number(), repMin: z.number(), repMax: z.number(), restSeconds: z.number(), supersetGroup: z.string().optional() })),
});
const history = z.object({
  id: z.string(), title: z.string(), date: z.string(), durationSec: z.number(),
  exercises: z.array(z.object({ exerciseId: z.string(), sets: z.array(z.object({ type: setType, weight: z.number(), reps: z.number() })) })),
  prs: z.array(z.object({ exerciseId: z.string(), kinds: z.array(z.enum(["weight", "1rm", "volume"])) })).optional(),
});
const active = z.object({
  title: z.string(), startedAt: z.number(),
  exercises: z.array(z.object({
    id: z.string(), exerciseId: z.string(), notes: z.string(), restSeconds: z.number(), supersetId: z.string().nullable(),
    sets: z.array(z.object({ id: z.string(), type: setType, weight: z.number().nullable(), reps: z.number().nullable(), completed: z.boolean() })),
  })),
});
const backup = z.object({
  version: z.literal(1), customExercises: z.array(exercise), routines: z.array(routine),
  folders: z.array(z.object({ id: z.string(), name: z.string() })).min(1), history: z.array(history), active: active.optional(),
});

/** Returns a validated backup, or null when the text is not a Liftlog backup. */
export function parseBackup(text: string): Backup | null {
  try {
    const r = backup.safeParse(JSON.parse(text));
    return r.success ? (stripUndefined(r.data) as Backup) : null;
  } catch {
    return null;
  }
}

// exactOptionalPropertyTypes: round-trip through JSON drops undefined keys.
const stripUndefined = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
