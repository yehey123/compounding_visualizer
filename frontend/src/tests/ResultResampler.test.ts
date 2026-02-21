import { describe, it, expect } from "vitest";
import { ResultResampler } from "../services/ResultResampler";
import { SimulationData } from "../types/simulation";

describe("ResultResampler", () => {
  it("should resample daily data to monthly data", () => {
    const resampler = new ResultResampler();
    const dailyData: SimulationData[] = [];
    
    // Create 60 days of data using UTC to avoid timezone issues
    for (let i = 0; i < 60; i++) {
      const date = new Date(Date.UTC(2025, 0, i + 1));
      dailyData.push({
        date: date.toISOString().split('T')[0],
        day: i,
        contributions: 1000,
        account_value: 1000 + i,
        gains: i,
        purchasing_power: 1000 + i
      });
    }

    const resampled = resampler.resampleToMonthly(dailyData);
    
    // Should have 3 points: Jan, Feb, and Mar
    expect(resampled.length).toBe(3);
    
    // Check if dates are different months
    const months = resampled.map(d => new Date(d.date).getMonth());
    const uniqueMonths = new Set(months);
    expect(uniqueMonths.size).toBe(resampled.length);
  });
});
