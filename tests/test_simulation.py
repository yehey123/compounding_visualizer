import pytest
import numpy as np
from app.simulation import (
    PHUITFStrategy,
    ForeignStrategy,
    SimulationEngine,
    StaticContributionStrategy,
    InflationLinkedContributionStrategy
)

def test_ph_uitf_strategy():
    strategy = PHUITFStrategy(annual_cagr=0.10, annual_fee_rate=0.015)
    days = np.arange(365)
    rates = strategy.get_net_daily_rates(days)
    assert len(rates) == 365
    assert np.allclose(rates, (1 + (0.10 - 0.015)) ** (1/365) - 1)

def test_foreign_strategy_amortization():
    # AmortizedUpfrontFee: upfront / years + annual
    # At day 365 (1 year), amortized upfront is upfront_fee_rate / 1
    strategy = ForeignStrategy(annual_cagr=0.10, upfront_fee_rate=0.01, annual_fee_rate=0.005)
    days = np.array([365])
    rates = strategy.get_net_daily_rates(days)
    expected_net_annual = 0.10 - (0.01/1.0 + 0.005)
    expected_daily = (1 + expected_net_annual) ** (1/365) - 1
    assert np.allclose(rates[0], expected_daily)

def test_static_contribution_strategy():
    strategy = StaticContributionStrategy(initial_amount=1000, topup_amount=100, topup_frequency_days=30)
    days = np.arange(61)
    inc = strategy.get_incremental_contributions(days)
    assert inc[0] == 1000
    assert inc[30] == 100
    assert inc[60] == 100
    assert np.sum(inc) == 1200
    
    cum = strategy.get_cumulative_contributions(days)
    assert cum[0] == 1000
    assert cum[29] == 1000
    assert cum[30] == 1100
    assert cum[60] == 1200

def test_inflation_linked_contribution_strategy():
    # Escalator: Base * (1+i)^floor(day/365)
    strategy = InflationLinkedContributionStrategy(
        initial_amount=1000, topup_amount=100, inflation_rate=0.10, topup_frequency_days=30
    )
    days = np.array([0, 30, 360, 390])
    inc = strategy.get_incremental_contributions(days)
    assert inc[0] == 1000
    assert inc[1] == 100 # day 30, year 0
    assert inc[2] == 100 # day 360, year 0
    # Day 390, year 1
    assert np.allclose(inc[3], 100 * (1.10))

def test_simulation_engine_vectorization():
    strategy = PHUITFStrategy(annual_cagr=0.10)
    engine = SimulationEngine(strategy)
    contrib = StaticContributionStrategy(initial_amount=1000, topup_amount=0)
    
    # Run for 10 years
    df = engine.run(contrib, years=10)
    assert len(df) == 3650
    # Final value should be 1000 * (1 + net_cagr)^10
    net_cagr = 0.10 - 0.015
    expected_final = 1000 * (1 + net_cagr)**10
    assert np.allclose(df['account_value'].iloc[-1], expected_final, rtol=1e-2)

def test_high_performance_scaling():
    import time
    strategy = PHUITFStrategy(annual_cagr=0.10)
    engine = SimulationEngine(strategy)
    contrib = StaticContributionStrategy(initial_amount=1000, topup_amount=100)
    
    start = time.time()
    df = engine.run(contrib, years=1000)
    end = time.time()
    
    assert len(df) == 365000
    assert (end - start) < 1.0 # Should be very fast (< 1s)
