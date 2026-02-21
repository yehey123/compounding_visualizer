import { FundStrategyConfig, SimulationResult } from "../types/simulation";

export class APIHandler {
  async fetchSimulation(
    initialAmount: number,
    topupAmount: number,
    topupFrequencyDays: number,
    years: number,
    funds: FundStrategyConfig[],
    inflationRate: number,
    matchInflation: boolean = false
  ): Promise<SimulationResult> {
    const body = {
      initial_amount: initialAmount,
      topup_amount: topupAmount,
      topup_frequency_days: topupFrequencyDays,
      years: years,
      inflation_rate: inflationRate / 100,
      match_inflation: matchInflation,
      funds: funds.map(fund => ({
        name: fund.name,
        fund_type: fund.fund_type,
        cagr: fund.cagr / 100,
        annual_fee_rate: fund.annualFeeRate / 100,
        upfront_fee_rate: fund.upfrontFeeRate / 100,
      }))
    };

    const response = await fetch('/simulate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw new Error('Simulation failed');
    }
    return response.json();
  }
}
