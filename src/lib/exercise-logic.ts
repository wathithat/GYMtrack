import type { CompletedWorkout, Equipment, Exercise, MuscleGroup } from './workout-types';

export function filterExercises(exercises: Exercise[], query: string, muscle: MuscleGroup | '', equipment: Equipment | '') {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return exercises.filter(e => (!muscle || e.muscleGroup === muscle) && (!equipment || e.equipment === equipment)
    && words.every(word => `${e.name} ${e.muscle} ${e.secondaryMuscles.join(' ')} ${e.equipment}`.toLowerCase().includes(word)));
}

export function exerciseHistory(history: CompletedWorkout[], exerciseId: string) {
  return history.flatMap(session => {
    const sets = session.exercises.filter(e => e.exerciseId === exerciseId).flatMap(e => e.sets);
    return sets.length ? [{ id: session.id, title: session.title, date: session.date, sets }] : [];
  }).sort((a, b) => b.date.localeCompare(a.date));
}

/** Epley estimate; an actual single rep is its lifted weight, not an extrapolation. */
export function estimatedOneRepMax(weight: number, reps: number) {
  if (weight <= 0 || reps <= 0) return 0;
  return reps === 1 ? weight : weight * (1 + reps / 30);
}

export function exerciseRecords(history: CompletedWorkout[], exerciseId: string) {
  const sets = exerciseHistory(history, exerciseId).flatMap(s => s.sets).filter(s => s.reps > 0);
  if (!sets.length) return null;
  return {
    heaviestWeight: Math.max(...sets.map(s => s.weight)),
    best1RM: Math.max(...sets.map(s => estimatedOneRepMax(s.weight, s.reps))),
    bestSetVolume: Math.max(...sets.map(s => s.weight * s.reps)),
  };
}

export function validateCustomExercise(name: string, restSeconds: number, exercises: Exercise[]): string | null {
  if (!name.trim()) return 'Enter an exercise name.';
  if (exercises.some(e => e.name.toLowerCase() === name.trim().toLowerCase())) return 'An exercise with this name already exists.';
  if (!Number.isInteger(restSeconds) || restSeconds < 15 || restSeconds > 600) return 'Rest time must be a whole number from 15 to 600 seconds.';
  return null;
}
