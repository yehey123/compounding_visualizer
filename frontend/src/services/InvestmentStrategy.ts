import { IInvestmentStrategy } from "../types/simulation";

const DAYS_PER_YEAR = 365;

export abstract class InvestmentStrategy implements IInvestmentStrategy {
  constructor(public readonly annualCagr: number) {}

  abstract calculateFee(principal: number, daysElapsed: number): number;
  abstract netReturnRate(daysElapsed: number): number;
}

export class PHUITFStrategy extends InvestmentStrategy {
  private readonly DEFAULT_ANNUAL_FEE = 0.015;

  constructor(
    annualCagr: number,
    private readonly annualFeeRate: number = 0.015
  ) {
    super(annualCagr);
  }

  calculateFee(principal: number, _daysElapsed: number): number {
    const dailyRate = this.annualFeeRate / DAYS_PER_YEAR;
    return principal * dailyRate;
  }

  netReturnRate(_daysElapsed: number): number {
    const netAnnual = this.annualCagr - this.annualFeeRate;
    if (netAnnual <= 0) return 0;
    return Math.pow(1 + netAnnual, 1 / DAYS_PER_YEAR) - 1;
  }
}

export class ForeignStrategy extends InvestmentStrategy {
  constructor(
    annualCagr: number,
    private readonly upfrontFeeRate: number = 0.006,
    private readonly annualFeeRate: number = 0.0003
  ) {
    super(annualCagr);
  }

  calculateFee(principal: number, daysElapsed: number): number {
    const upfrontFee = principal * this.upfrontFeeRate;
    const yearsElapsed = daysElapsed / DAYS_PER_YEAR;
    const annualMaintenance = principal * this.annualFeeRate * yearsElapsed;
    return upfrontFee + annualMaintenance;
  }

  netReturnRate(daysElapsed: number): number {
    const years = Math.max(daysElapsed / DAYS_PER_YEAR, 1);
    const amortizedUpfront = this.upfrontFeeRate / years;
    const effectiveAnnualFee = amortizedUpfront + this.annualFeeRate;
    const netAnnual = this.annualCagr - effectiveAnnualFee;
    if (netAnnual <= 0) return 0;
    return Math.pow(1 + netAnnual, 1 / DAYS_PER_YEAR) - 1;
  }
}
