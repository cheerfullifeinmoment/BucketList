import { describe, expect, it } from "vitest";
import {
  getItemPercent,
  getItemProgress,
  getProgressCurrent,
  getRangeFraction,
  isRangeComplete,
  normalizeProgress,
} from "./progress";

describe("progress helpers", () => {
  it("validates ranges and only clamps current when asked", () => {
    expect(normalizeProgress({ start: 0, end: 100 })).toEqual({ start: 0, end: 100 });
    expect(normalizeProgress({ start: 0, end: 100, current: 23.5 })).toEqual({ start: 0, end: 100, current: 23.5 });
    expect(normalizeProgress({ start: 10, end: 10 })).toBeUndefined();
    expect(normalizeProgress({ start: 100, end: 0 })).toBeUndefined();
    expect(normalizeProgress({ start: 0, end: 100, current: 120 })).toBeUndefined();
    expect(normalizeProgress({ start: 0, end: 100, current: 120 }, true)).toEqual({
      start: 0,
      end: 100,
      current: 100,
    });
    expect(normalizeProgress({ start: 0, end: 100, current: "23" })).toBeUndefined();
    expect(normalizeProgress(null)).toBeUndefined();
  });

  it("defaults current to start and computes fractions and percentages", () => {
    const progress = { start: 0, end: 100, current: 23 };
    expect(getRangeFraction(progress)).toBeCloseTo(0.23);
    expect(getProgressCurrent({ start: 5, end: 10 })).toBe(5);
    expect(getItemPercent({ completed: false, progress })).toBe(23);
    expect(getItemPercent({ completed: true, progress })).toBe(100);
    expect(getItemPercent({ completed: false })).toBe(0);
    expect(getItemPercent({ completed: true })).toBe(100);
    expect(getRangeFraction({ start: 50, end: 150, current: 75 })).toBeCloseTo(0.25);
    expect(isRangeComplete({ start: 0, end: 100, current: 100 })).toBe(true);
    expect(isRangeComplete({ start: 0, end: 100, current: 99 })).toBe(false);
    expect(getItemProgress({ completed: false, progress: { start: 0, end: 100, current: 150 } })).toBe(1);
  });
});
