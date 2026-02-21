import { describe, it, expect } from "vitest";
import { SimulationEngine } from "../services/SimulationEngine";
import { PHUITFStrategy } from "../services/InvestmentStrategy";

describe("SimulationEngine", () => {
  it("should run basic simulation and produce data points", () => {
    const engine = new SimulationEngine();
    const strategy = new PHUITFStrategy(0.1, 0.015);
    const results = engine.simulate(10000, 500, 30, 365, strategy);
    
    expect(results.length).toBe(365);
    expect(results[0].account_value).toBeGreaterThan(10000);
    expect(results[364].contributions).toBe(10000 + (Math.floor(364 / 30) * 500));
  });

  it("should handle zero top-ups correctly", () => {
    const engine = new SimulationEngine();
    const strategy = new PHUITFStrategy(0.1, 0.015);
    const results = engine.simulate(10000, 0, 30, 365, strategy);
    
    results.forEach(point => {
      expect(point.contributions).toBe(10000);
    });
  });

  it("should calculate purchasing power based on inflation", () => {
    const engine = new SimulationEngine();
    const strategy = new PHUITFStrategy(0.1, 0); // 10% CAGR, no fees
    const inflationRate = 0.1; // 10% inflation
    const results = engine.simulate(10000, 0, 30, 365, strategy, inflationRate);
    
    // With 10% growth and 10% inflation, purchasing power should be roughly constant
    const lastPoint = results[results.length - 1];
    expect(lastPoint.purchasing_power).toBeCloseTo(10000, -1);
  });

  it("should escalate top-ups when matchInflation is enabled", () => {
    const engine = new SimulationEngine();
    const strategy = new PHUITFStrategy(0.1, 0);
    const inflationRate = 0.1;
    const topupAmount = 1000;
    
    // Day 365 is the first day of the second year
    const results = engine.simulate(10000, topupAmount, 365, 366, strategy, inflationRate, true);
    
    // Year 0 top-up (none on day 0, first one on day 365 if frequency is 365?)
    // Actually the engine does: if (day > 0 && day % topupFrequencyDays === 0)
    // So day 365 will have a top-up.
    // yearsElapsed = floor(365 / 365) = 1.
    // So escalatedTopup = 1000 * (1.1)^1 = 1100.
    
    expect(results[365].contributions).toBe(10000 + 1100);
  });
});
