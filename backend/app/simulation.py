"""
Simulation Engine for Compound Interest Calculations

Implements vectorized 1000-year daily simulations with monthly resampling.
Uses NumPy for high-performance calculations and Pandas for data management.
"""

import abc
from datetime import date, timedelta
from typing import Optional
import numpy as np
import pandas as pd

from .constants import (
    DAYS_PER_YEAR,
    DEFAULT_YEARS,
    MAX_YEARS,
    DEFAULT_TOPUP_FREQUENCY_DAYS,
)


class BaseFeeStructure(abc.ABC):
    @abc.abstractmethod
    def get_daily_fee_rates(self, days_array: np.ndarray) -> np.ndarray:
        """Returns the daily fee rate for each day in the simulation."""
        pass


class FlatAnnualFee(BaseFeeStructure):
    def __init__(self, annual_fee_rate: float) -> None:
        self.annual_fee_rate = annual_fee_rate

    def get_daily_fee_rates(self, days_array: np.ndarray) -> np.ndarray:
        return np.full_like(days_array, self.annual_fee_rate, dtype=float)


class AmortizedUpfrontFee(BaseFeeStructure):
    def __init__(self, upfront_fee_rate: float, annual_fee_rate: float) -> None:
        self.upfront_fee_rate = upfront_fee_rate
        self.annual_fee_rate = annual_fee_rate

    def get_daily_fee_rates(self, days_array: np.ndarray) -> np.ndarray:
        years = np.maximum(days_array / DAYS_PER_YEAR, 1.0)
        amortized_upfront = self.upfront_fee_rate / years
        return amortized_upfront + self.annual_fee_rate


class InvestmentStrategy(abc.ABC):
    def __init__(self, annual_cagr: float, fee_structure: BaseFeeStructure) -> None:
        self.annual_cagr = annual_cagr
        self.fee_structure = fee_structure

    def get_net_daily_rates(self, days_array: np.ndarray) -> np.ndarray:
        annual_fees = self.fee_structure.get_daily_fee_rates(days_array)
        net_annuals = np.maximum(self.annual_cagr - annual_fees, 0.0)
        return (1 + net_annuals) ** (1 / DAYS_PER_YEAR) - 1


class PHUITFStrategy(InvestmentStrategy):
    def __init__(self, annual_cagr: float, annual_fee_rate: float = 0.015) -> None:
        super().__init__(annual_cagr, FlatAnnualFee(annual_fee_rate))


class ForeignStrategy(InvestmentStrategy):
    def __init__(
        self,
        annual_cagr: float,
        upfront_fee_rate: float = 0.006,
        annual_fee_rate: float = 0.0003,
    ) -> None:
        super().__init__(annual_cagr, AmortizedUpfrontFee(upfront_fee_rate, annual_fee_rate))


class BaseContributionStrategy(abc.ABC):
    @abc.abstractmethod
    def get_incremental_contributions(self, days_array: np.ndarray) -> np.ndarray:
        """Returns an array of incremental contributions for each day."""
        pass

    @abc.abstractmethod
    def get_cumulative_contributions(self, days_array: np.ndarray) -> np.ndarray:
        """Returns an array of cumulative contributions for each day."""
        pass


class StaticContributionStrategy(BaseContributionStrategy):
    def __init__(
        self,
        initial_amount: float,
        topup_amount: float,
        topup_frequency_days: int = DEFAULT_TOPUP_FREQUENCY_DAYS,
    ) -> None:
        self.initial_amount = initial_amount
        self.topup_amount = topup_amount
        self.topup_frequency_days = topup_frequency_days

    def get_incremental_contributions(self, days_array: np.ndarray) -> np.ndarray:
        incremental = np.zeros_like(days_array, dtype=float)
        incremental[0] = self.initial_amount
        if self.topup_amount > 0:
            topup_mask = (days_array > 0) & (days_array % self.topup_frequency_days == 0)
            incremental[topup_mask] = self.topup_amount
        return incremental

    def get_cumulative_contributions(self, days_array: np.ndarray) -> np.ndarray:
        topups_elapsed = days_array // self.topup_frequency_days
        initial_contributions = np.full_like(days_array, self.initial_amount, dtype=float)
        topup_contributions = np.where(topups_elapsed > 0, topups_elapsed * self.topup_amount, 0.0)
        return initial_contributions + topup_contributions


class InflationLinkedContributionStrategy(BaseContributionStrategy):
    def __init__(
        self,
        initial_amount: float,
        topup_amount: float,
        inflation_rate: float,
        topup_frequency_days: int = DEFAULT_TOPUP_FREQUENCY_DAYS,
    ) -> None:
        self.initial_amount = initial_amount
        self.topup_amount = topup_amount
        self.inflation_rate = inflation_rate
        self.topup_frequency_days = topup_frequency_days

    def get_incremental_contributions(self, days_array: np.ndarray) -> np.ndarray:
        incremental = np.zeros_like(days_array, dtype=float)
        incremental[0] = self.initial_amount
        
        if self.topup_amount > 0:
            topup_mask = (days_array > 0) & (days_array % self.topup_frequency_days == 0)
            # Escalator: Flow_t = Base * (1+i)^floor(t/365)
            # We use floor(day / 365) to apply the annual step function
            years_elapsed = days_array // DAYS_PER_YEAR
            # Use np.power for vectorization
            escalated_topups = self.topup_amount * np.power(1 + self.inflation_rate, years_elapsed.astype(float))
            incremental[topup_mask] = escalated_topups[topup_mask]
            
        return incremental

    def get_cumulative_contributions(self, days_array: np.ndarray) -> np.ndarray:
        incremental = self.get_incremental_contributions(days_array)
        return np.cumsum(incremental)


class SimulationEngine:
    def __init__(self, strategy: InvestmentStrategy) -> None:
        self.strategy = strategy

    def run(
        self,
        contribution_strategy: BaseContributionStrategy,
        years: int = DEFAULT_YEARS,
        inflation_rate: float = 0.0,
    ) -> pd.DataFrame:
        total_days = min(years, MAX_YEARS) * DAYS_PER_YEAR
        days_array = np.arange(total_days, dtype=np.int64)

        incremental_contributions = contribution_strategy.get_incremental_contributions(days_array)
        contributions = contribution_strategy.get_cumulative_contributions(days_array)

        net_daily_rates = self.strategy.get_net_daily_rates(days_array)
        growth_factors = 1 + net_daily_rates
        cum_growth_factors = np.cumprod(growth_factors)

        # Vectorized path calculation for periodic contributions
        # Vt = Pi_t * Sum(Ci / Pi_i)
        normalized_contributions = incremental_contributions / cum_growth_factors
        cum_normalized_contributions = np.cumsum(normalized_contributions)
        account_value = cum_normalized_contributions * cum_growth_factors

        # Use native Python dates for extreme horizons to avoid Pandas Timestamp overflow
        start_date = date.today()
        dates = [start_date + timedelta(days=int(d)) for d in days_array]

        # Calculate purchasing power (discounted by inflation)
        daily_inflation = (1 + inflation_rate) ** (1 / DAYS_PER_YEAR) - 1
        inflation_factors = np.power(1 + daily_inflation, days_array.astype(float))
        
        # Real terms calculation
        purchasing_power = account_value / inflation_factors
        # Sum of discounted incremental contributions
        purchasing_power_contributions = np.cumsum(incremental_contributions / inflation_factors)
        purchasing_power_gains = purchasing_power - purchasing_power_contributions

        df = pd.DataFrame(
            {
                "date": dates,
                "day": days_array,
                "contributions": contributions,
                "account_value": account_value,
                "gains": account_value - contributions,
                "purchasing_power": purchasing_power,
                "purchasing_power_contributions": purchasing_power_contributions,
                "purchasing_power_gains": purchasing_power_gains,
            }
        )

        return df
