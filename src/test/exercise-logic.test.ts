import { describe, expect, it } from 'vitest';
import { EXERCISE_LIBRARY, EQUIPMENT_TYPES, MUSCLE_GROUPS } from '../lib/exercise-library';
import { exerciseHistory, exerciseRecords, estimatedOneRepMax, filterExercises, validateCustomExercise } from '../lib/exercise-logic';
import { HISTORY } from '../lib/mock-data';

describe('exercise library', () => {
  it('seeds more than 100 unique standard gym exercises', () => {
    expect(EXERCISE_LIBRARY.length).toBeGreaterThan(100);
    expect(new Set(EXERCISE_LIBRARY.map(e => e.id)).size).toBe(EXERCISE_LIBRARY.length);
    expect(new Set(EXERCISE_LIBRARY.map(e => e.name)).size).toBe(EXERCISE_LIBRARY.length);
    expect(EXERCISE_LIBRARY.map(e => e.name)).toEqual(expect.arrayContaining(['Barbell Bench Press', 'Incline Dumbbell Press', 'Lat Pulldown', 'Barbell Squat', 'Romanian Deadlift', 'Dumbbell Lateral Raise']));
  });
  it('covers every requested muscle group and equipment type', () => {
    expect(new Set(EXERCISE_LIBRARY.map(e => e.muscleGroup))).toEqual(new Set(MUSCLE_GROUPS));
    expect(new Set(EXERCISE_LIBRARY.map(e => e.equipment))).toEqual(new Set(EQUIPMENT_TYPES));
    expect(EXERCISE_LIBRARY.every(e => e.instructions.length >= 3 && e.defaultRestSeconds > 0)).toBe(true);
  });
  it('combines real-time search with muscle and equipment filters', () => {
    const results = filterExercises(EXERCISE_LIBRARY, '  INCLINE  press ', 'Chest', 'Dumbbell');
    expect(results.map(e => e.id)).toEqual(['incline-db']);
    expect(filterExercises(EXERCISE_LIBRARY, 'squat', 'Chest', '')).toEqual([]);
  });
});
describe('exercise history and records', () => {
  it('includes every matching past session, newest first, and excludes other exercises', () => {
    expect(exerciseHistory(HISTORY, 'bench').map(s => s.id)).toEqual(['h4', 'h1']);
    expect(exerciseHistory(HISTORY, 'burpee')).toEqual([]);
  });
  it('returns all-time heaviest weight', () => {
    expect(exerciseRecords(HISTORY, 'bench')?.heaviestWeight).toBe(80);
  });
  it('returns the best Epley 1RM, with actual weight for single reps', () => {
    expect(exerciseRecords(HISTORY, 'bench')?.best1RM).toBeCloseTo(101.3333333);
    expect(estimatedOneRepMax(100, 1)).toBe(100);
    expect(estimatedOneRepMax(0, 10)).toBe(0);
  });
  it('returns best single-set volume as kg times reps', () => {
    expect(exerciseRecords(HISTORY, 'bench')?.bestSetVolume).toBe(640);
    expect(exerciseRecords(HISTORY, 'burpee')).toBeNull();
  });
});
describe('custom exercise validation', () => {
  it('rejects blank and duplicate names', () => {
    expect(validateCustomExercise(' ', 90, EXERCISE_LIBRARY)).not.toBeNull();
    expect(validateCustomExercise(' barbell bench press ', 90, EXERCISE_LIBRARY)).not.toBeNull();
    expect(validateCustomExercise('My Gym Press', 75, EXERCISE_LIBRARY)).toBeNull();
  });
  it('accepts only whole-second rest times from 15 to 600', () => {
    expect(validateCustomExercise('My Lift', 15, [])).toBeNull();
    expect(validateCustomExercise('My Lift', 600, [])).toBeNull();
    for (const seconds of [0, 14, 601, 90.5]) expect(validateCustomExercise('My Lift', seconds, [])).not.toBeNull();
  });
});
