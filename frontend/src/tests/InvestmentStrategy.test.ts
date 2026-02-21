import { describe, it, expect } from "vitest";
import { PHUITFStrategy, ForeignStrategy } from "../services/InvestmentStrategy";

describe("InvestmentStrategy", () => {
  describe("PHUITFStrategy", () => {
    it("should calculate daily fee correctly", () => {
      const annualFee = 0.015;
      const strategy = new PHUITFStrategy(0.1, annualFee);
      const principal = 10000;
      const expectedDailyFee = (principal * annualFee) / 365;
      expect(strategy.calculateFee(principal, 0)).toBeCloseTo(expectedDailyFee);
    });

    it("should calculate net return rate correctly", () => {
      const cagr = 0.1;
      const annualFee = 0.015;
      const strategy = new PHUITFStrategy(cagr, annualFee);
      const netAnnual = cagr - annualFee;
      const expectedDailyRate = Math.pow(1 + netAnnual, 1 / 365) - 1;
      expect(strategy.netReturnRate(0)).toBeCloseTo(expectedDailyRate);
    });

    it("should return 0 net rate if CAGR <= fee", () => {
      const strategy = new PHUITFStrategy(0.01, 0.015);
      expect(strategy.netReturnRate(0)).toBe(0);
    });
  });

  describe("ForeignStrategy", () => {
    it("should calculate upfront fee and maintenance fee", () => {
      const upfrontRate = 0.006;
      const annualRate = 0.0003;
      const strategy = new ForeignStrategy(0.1, upfrontRate, annualRate);
      const principal = 10000;
      const daysElapsed = 365;
      const expectedUpfront = principal * upfrontRate;
      const expectedAnnual = principal * annualRate * (daysElapsed / 365);
      expect(strategy.calculateFee(principal, daysElapsed)).toBeCloseTo(expectedUpfront + expectedAnnual);
    });

    it("should calculate net return rate correctly over time", () => {
      const cagr = 0.1;
      const upfrontRate = 0.006;
      const annualRate = 0.0003;
      const strategy = new ForeignStrategy(cagr, upfrontRate, annualRate);
      
      // After 1 year
      const amortizedUpfront = upfrontRate / 1;
      const effectiveFee = amortizedUpfront + annualRate;
      const netAnnual = cagr - effectiveFee;
      const expectedDailyRate = Math.pow(1 + netAnnual, 1 / 365) - 1;
      expect(strategy.netReturnRate(365)).toBeCloseTo(expectedDailyRate);
    });
  });
});
