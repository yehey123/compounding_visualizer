import { ISimulationEngine, IInvestmentStrategy, SimulationData } from "../types/simulation";

export class SimulationEngine implements ISimulationEngine {
  simulate(
    initialAmount: number,
    topupAmount: number,
    topupFrequencyDays: number,
    days: number,
    strategy: IInvestmentStrategy,
    inflationRate: number = 0,
    matchInflation: boolean = false
  ): SimulationData[] {
    const results: SimulationData[] = [];
    let currentAccountValue = initialAmount;
    let totalContributions = initialAmount;

    const dailyInflation = Math.pow(1 + inflationRate, 1 / 365) - 1;

    for (let day = 0; day < days; day++) {
      // Apply growth first (assuming growth happens on the existing balance)
      const dailyRate = strategy.netReturnRate(day);
      currentAccountValue *= (1 + dailyRate);

      // Apply top-up
      if (day > 0 && day % topupFrequencyDays === 0) {
        let currentTopup = topupAmount;
        if (matchInflation) {
          // Escalator: Flow_t = Base * (1+i)^floor(t/365)
          const yearsElapsed = Math.floor(day / 365);
          currentTopup = topupAmount * Math.pow(1 + inflationRate, yearsElapsed);
        }
        
        currentAccountValue += currentTopup;
        totalContributions += currentTopup;
      }

      const today = new Date();
      today.setDate(today.getDate() + day);

      const inflationFactor = Math.pow(1 + dailyInflation, day);
      const purchasingPower = currentAccountValue / inflationFactor;

      results.push({
        date: today.toISOString().split('T')[0],
        day,
        contributions: totalContributions,
        account_value: currentAccountValue,
        gains: currentAccountValue - totalContributions,
        purchasing_power: purchasingPower
      });
    }

    return results;
  }
}
