import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { WorkoutProvider, useWorkout } from '../lib/workout-store';
import type { Exercise } from '../lib/workout-types';

const custom: Exercise = { id: 'custom-test', name: 'Gym Press', muscle: 'Chest', muscleGroup: 'Chest', secondaryMuscles: ['Triceps'], equipment: 'Machine', defaultRestSeconds: 75, instructions: [], custom: true };

describe('custom exercises in workout state', () => {
  it('uses the saved custom rest timer in logging and auto rest', () => {
    const { result } = renderHook(() => useWorkout(), { wrapper: WorkoutProvider });
    act(() => result.current.dispatch({ type: 'createExercise', exercise: custom }));
    act(() => result.current.dispatch({ type: 'addExercise', exerciseId: custom.id }));
    const added = result.current.state.active.exercises.at(-1);
    expect(added?.exerciseId).toBe('custom-test');
    expect(added?.restSeconds).toBe(75);
    const set = added?.sets[0];
    if (!added || !set) throw new Error('Custom exercise was not added');
    act(() => result.current.dispatch({ type: 'toggleComplete', exId: added.id, setId: set.id, now: 1000 }));
    expect(result.current.state.rest).toEqual({ endsAt: 76000, total: 75 });
  });
  it('retains custom definitions and completed sets after finishing a workout', () => {
    const { result } = renderHook(() => useWorkout(), { wrapper: WorkoutProvider });
    act(() => result.current.dispatch({ type: 'startEmpty', at: 1000 }));
    act(() => result.current.dispatch({ type: 'createExercise', exercise: custom }));
    act(() => result.current.dispatch({ type: 'addExercise', exerciseId: custom.id }));
    const exercise = result.current.state.active.exercises[0];
    const set = exercise?.sets[0];
    if (!exercise || !set) throw new Error('Custom exercise was not added');
    act(() => result.current.dispatch({ type: 'patchSet', exId: exercise.id, setId: set.id, patch: { weight: 50, reps: 10 } }));
    act(() => result.current.dispatch({ type: 'toggleComplete', exId: exercise.id, setId: set.id, now: 2000 }));
    act(() => result.current.dispatch({ type: 'finish', now: 5000 }));
    expect(result.current.state.exercises.find(e => e.id === 'custom-test')).toEqual(custom);
    expect(result.current.state.history.at(-1)?.exercises).toEqual([{ exerciseId: 'custom-test', sets: [{ type: 'normal', weight: 50, reps: 10 }] }]);
  });
});
