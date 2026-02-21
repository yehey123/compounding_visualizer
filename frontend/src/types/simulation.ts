export interface FundStrategyConfig {
  id: string;
  name: string;
  fund_type: "uitf" | "foreign";
  cagr: number;
  annualFeeRate: number;
  upfrontFeeRate: number;
}

export interface SimulationData {
  date: string;
  day: number;
  contributions: number;
  account_value: number;
  account_value_nominal?: number;
  gains: number;
  purchasing_power: number;
}

export interface FundSummary {
  final_value: number;
  total_contributions: number;
  total_gains: number;
  cagr: number;
  net_cagr: number;
  purchasing_power: number;
}

export interface ISimulationResponse {
  paths: Record<string, SimulationData[]>;
  summaries: Record<string, FundSummary>;
}

export interface SimulationResult extends ISimulationResponse {}

export interface ISimulationEngine {
  simulate(
    initialAmount: number,
    topupAmount: number,
    topupFrequencyDays: number,
    days: number,
    strategy: IInvestmentStrategy,
    inflationRate?: number,
    matchInflation?: boolean
  ): SimulationData[];
}

export interface IInvestmentStrategy {
  readonly annualCagr: number;
  calculateFee(principal: number, daysElapsed: number): number;
  netReturnRate(daysElapsed: number): number;
}
