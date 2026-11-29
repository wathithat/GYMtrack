import type { CompletedWorkout, Folder, Routine } from "./workout-types";
import { EXERCISE_LIBRARY } from "./exercise-library";

export const EXERCISES = EXERCISE_LIBRARY;

export const exerciseById = (id: string) => EXERCISES.find((e) => e.id === id);

export const DEFAULT_FOLDER_ID = "my-routines";
export const FOLDERS: Folder[] = [{ id: DEFAULT_FOLDER_ID, name: "My Routines" }];

export const ROUTINES: Routine[] = [
  {
    id: "push",
    name: "Push Day",
    folderId: DEFAULT_FOLDER_ID,
    exercises: [
      { exerciseId: "bench", sets: 4, restSeconds: 180, repMin: 6, repMax: 8 },
      { exerciseId: "ohp", sets: 3, restSeconds: 120, repMin: 6, repMax: 8 },
      { exerciseId: "lat-raise", sets: 3, restSeconds: 60, repMin: 10, repMax: 12, supersetGroup: "a" },
      { exerciseId: "pushdown", sets: 3, restSeconds: 60, repMin: 10, repMax: 12, supersetGroup: "a" },
    ],
  },
  {
    id: "pull",
    name: "Pull Day",
    folderId: DEFAULT_FOLDER_ID,
    exercises: [
      { exerciseId: "deadlift", sets: 3, restSeconds: 180, repMin: 3, repMax: 5 },
      { exerciseId: "row", sets: 4, restSeconds: 120, repMin: 6, repMax: 8 },
      { exerciseId: "lat-pd", sets: 3, restSeconds: 90, repMin: 8, repMax: 10 },
      { exerciseId: "curl", sets: 3, restSeconds: 60, repMin: 10, repMax: 12 },
    ],
  },
  {
    id: "legs",
    name: "Leg Day",
    folderId: DEFAULT_FOLDER_ID,
    exercises: [
      { exerciseId: "squat", sets: 4, restSeconds: 180, repMin: 4, repMax: 6 },
      { exerciseId: "rdl", sets: 3, restSeconds: 120, repMin: 6, repMax: 8 },
      { exerciseId: "leg-press", sets: 3, restSeconds: 90, repMin: 10, repMax: 12 },
    ],
  },
];

// Fixed dates keep server and client renders identical.
export const HISTORY: CompletedWorkout[] = [
  {
    id: "h1", title: "Push Day", date: "2026-11-12T07:30:00Z", durationSec: 3720,
    exercises: [
      { exerciseId: "bench", sets: [
        { type: "warmup", weight: 40, reps: 10 },
        { type: "normal", weight: 75, reps: 8 },
        { type: "normal", weight: 75, reps: 8 },
        { type: "normal", weight: 75, reps: 7 },
      ] },
      { exerciseId: "ohp", sets: [
        { type: "normal", weight: 45, reps: 8 },
        { type: "normal", weight: 45, reps: 7 },
        { type: "normal", weight: 45, reps: 6 },
      ] },
    ],
  },
  {
    id: "h2", title: "Leg Day", date: "2026-11-16T07:30:00Z", durationSec: 4100,
    exercises: [
      { exerciseId: "squat", sets: [
        { type: "warmup", weight: 60, reps: 8 },
        { type: "normal", weight: 100, reps: 6 },
        { type: "normal", weight: 100, reps: 6 },
        { type: "normal", weight: 100, reps: 5 },
        { type: "normal", weight: 100, reps: 5 },
      ] },
      { exerciseId: "rdl", sets: [
        { type: "normal", weight: 80, reps: 8 },
        { type: "normal", weight: 80, reps: 8 },
        { type: "normal", weight: 80, reps: 8 },
      ] },
    ],
  },
  {
    id: "h3", title: "Pull Day", date: "2026-11-20T07:30:00Z", durationSec: 3900,
    exercises: [
      { exerciseId: "deadlift", sets: [
        { type: "normal", weight: 140, reps: 5 },
        { type: "normal", weight: 140, reps: 5 },
        { type: "normal", weight: 140, reps: 4 },
      ] },
      { exerciseId: "row", sets: [
        { type: "normal", weight: 70, reps: 8 },
        { type: "normal", weight: 70, reps: 8 },
        { type: "normal", weight: 70, reps: 7 },
        { type: "failure", weight: 70, reps: 6 },
      ] },
      { exerciseId: "curl", sets: [
        { type: "normal", weight: 14, reps: 12 },
        { type: "normal", weight: 14, reps: 11 },
        { type: "drop", weight: 10, reps: 10 },
      ] },
    ],
  },
  {
    id: "h4", title: "Push Day", date: "2026-11-26T07:30:00Z", durationSec: 3840,
    exercises: [
      { exerciseId: "bench", sets: [
        { type: "warmup", weight: 40, reps: 10 },
        { type: "normal", weight: 80, reps: 8 },
        { type: "normal", weight: 80, reps: 8 },
        { type: "normal", weight: 80, reps: 7 },
        { type: "failure", weight: 80, reps: 6 },
      ] },
      { exerciseId: "ohp", sets: [
        { type: "normal", weight: 47.5, reps: 8 },
        { type: "normal", weight: 47.5, reps: 7 },
        { type: "normal", weight: 47.5, reps: 6 },
      ] },
      { exerciseId: "lat-raise", sets: [
        { type: "normal", weight: 10, reps: 15 },
        { type: "normal", weight: 10, reps: 13 },
        { type: "normal", weight: 10, reps: 12 },
      ] },
      { exerciseId: "pushdown", sets: [
        { type: "normal", weight: 30, reps: 12 },
        { type: "normal", weight: 30, reps: 12 },
        { type: "normal", weight: 30, reps: 10 },
      ] },
    ],
  },
];
