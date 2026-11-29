// Plain serializable shapes so they map 1:1 to future Supabase tables.
export type SetType = "normal" | "warmup" | "drop" | "failure";
export type MuscleGroup = "Chest" | "Back" | "Legs" | "Shoulders" | "Biceps" | "Triceps" | "Core" | "Full Body";
export type Equipment = "Barbell" | "Dumbbell" | "Machine" | "Cable" | "Bodyweight";

export interface Exercise {
  id: string;
  name: string;
  muscle: string;
  muscleGroup: MuscleGroup;
  secondaryMuscles: string[];
  equipment: Equipment;
  instructions: string[];
  defaultRestSeconds: number;
  custom?: boolean;
}

export interface WorkoutSet {
  id: string;
  type: SetType;
  weight: number | null;
  reps: number | null;
  completed: boolean;
}

export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  notes: string;
  restSeconds: number;
  supersetId: string | null;
  sets: WorkoutSet[];
}

export interface ActiveWorkout {
  title: string;
  startedAt: number; // epoch ms, 0 until set on the client
  exercises: WorkoutExercise[];
}

export interface LoggedSet {
  type: SetType;
  weight: number;
  reps: number;
}

export type PRKind = "weight" | "1rm" | "volume";

export interface CompletedWorkout {
  id: string;
  title: string;
  date: string; // ISO
  durationSec: number;
  exercises: { exerciseId: string; sets: LoggedSet[] }[];
  prs?: { exerciseId: string; kinds: PRKind[] }[];
}

export interface RoutineExercise {
  exerciseId: string;
  sets: number;
  repMin: number;
  repMax: number;
  restSeconds: number;
  supersetGroup?: string;
}

export interface Routine {
  id: string;
  name: string;
  folderId: string;
  exercises: RoutineExercise[];
}

export interface Folder {
  id: string;
  name: string;
}
