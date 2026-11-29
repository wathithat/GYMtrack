import { describe, expect, it } from "vitest";
import { platesPerSide, setTotal, workoutTotals } from "../lib/workout-logic";

describe("plate calculator", () => {
  it("100kg needs 25 + 15 per side", () => {
    expect(platesPerSide(100).plates).toEqual([25, 15]);
  });
  it("62.5kg needs 20 + 1.25 per side", () => {
    expect(platesPerSide(62.5).plates).toEqual([20, 1.25]);
  });
  it("reports leftover weight that plates cannot make", () => {
    expect(platesPerSide(21).remainder).toBe(1);
  });
});

describe("workout totals", () => {
  it("counts only completed sets", () => {
    const t = workoutTotals({
      title: "", startedAt: 0,
      exercises: [{ id: "e", exerciseId: "bench", notes: "", restSeconds: 90, supersetId: null, sets: [
        { id: "1", type: "normal", weight: 80, reps: 8, completed: true },
        { id: "2", type: "normal", weight: 80, reps: 8, completed: false },
      ] }],
    });
    expect(t).toEqual({ volume: 640, sets: 1 });
  });
});

describe("set total", () => {
  it("is kg x reps", () => {
    expect(setTotal({ weight: 80, reps: 8 })).toBe(640);
  });
  it("is 0 until both weight and reps are entered", () => {
    expect(setTotal({ weight: 80, reps: null })).toBe(0);
    expect(setTotal({ weight: null, reps: 8 })).toBe(0);
  });
});
