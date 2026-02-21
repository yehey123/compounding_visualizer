import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { APIHandler } from "../services/APIHandler";
import { FundStrategyConfig, SimulationResult } from "../types/simulation";

const apiHandler = new APIHandler();

export function useSimulation(
  initialAmount: number,
  topupAmount: number,
  topupFrequencyDays: number,
  timeHorizonYears: number,
  funds: FundStrategyConfig[],
  inflationRate: number,
  matchInflation: boolean = false
) {
  return useQuery<SimulationResult>({
    queryKey: [
      "simulation",
      initialAmount,
      topupAmount,
      topupFrequencyDays,
      timeHorizonYears,
      funds.map((f) => `${f.id}-${f.cagr}-${f.annualFeeRate}-${f.upfrontFeeRate}`).join(","),
      inflationRate,
      matchInflation,
    ],
    queryFn: () =>
      apiHandler.fetchSimulation(
        initialAmount,
        topupAmount,
        topupFrequencyDays,
        timeHorizonYears,
        funds,
        inflationRate,
        matchInflation
      ),
    refetchOnWindowFocus: false,
    placeholderData: keepPreviousData,
    enabled:
      initialAmount > 0 &&
      timeHorizonYears > 0 &&
      topupFrequencyDays > 0 &&
      funds.every((f) => !isNaN(f.cagr) && !isNaN(f.annualFeeRate) && !isNaN(f.upfrontFeeRate)),
  });
}
