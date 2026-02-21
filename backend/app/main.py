"""
FastAPI Application for Compounding Visualizer Backend.

Main application entry point that sets up routes and integrates the simulation engine.
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .simulation import (
    InvestmentStrategy,
    PHUITFStrategy,
    ForeignStrategy,
    SimulationEngine,
    StaticContributionStrategy,
    InflationLinkedContributionStrategy,
)
from .api import (
    SimulationRequest,
    SimulationResponse,
    HealthCheck,
    FundStrategyConfig,
    FundSummary,
)
from .resampling import ResultResampler

app = FastAPI(title="Compounding Visualizer API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.get("/health", response_model=HealthCheck)
async def health_check() -> dict:
    return {"status": "healthy"}


def create_strategy(config: FundStrategyConfig) -> InvestmentStrategy:
    if config.fund_type == "uitf":
        return PHUITFStrategy(
            annual_cagr=config.cagr, annual_fee_rate=config.annual_fee_rate
        )
    if config.fund_type == "foreign":
        return ForeignStrategy(
            annual_cagr=config.cagr,
            upfront_fee_rate=config.upfront_fee_rate,
            annual_fee_rate=config.annual_fee_rate,
        )
    raise ValueError(f"Unknown fund type: {config.fund_type}")


def perform_simulations(request: SimulationRequest) -> dict:
    resampler = ResultResampler()
    results = {}
    summaries = {}

    if request.match_inflation:
        contribution_strategy = InflationLinkedContributionStrategy(
            initial_amount=request.initial_amount,
            topup_amount=request.topup_amount,
            inflation_rate=request.inflation_rate,
            topup_frequency_days=request.topup_frequency_days,
        )
    else:
        contribution_strategy = StaticContributionStrategy(
            initial_amount=request.initial_amount,
            topup_amount=request.topup_amount,
            topup_frequency_days=request.topup_frequency_days,
        )

    for i, fund_config in enumerate(request.funds):
        strategy = create_strategy(fund_config)
        engine = SimulationEngine(strategy)
        df = engine.run(
            contribution_strategy=contribution_strategy,
            years=request.years,
            inflation_rate=request.inflation_rate,
        )
        monthly_df = resampler.resample_to_monthly(df)

        results[f"path_{i}"] = monthly_df.to_dict("records")
        
        # Calculate approximate net CAGR
        net_cagr = fund_config.cagr - fund_config.annual_fee_rate
        if fund_config.fund_type == "foreign":
            net_cagr -= (fund_config.upfront_fee_rate / request.years)

        summaries[f"summary_{i}"] = FundSummary(
            final_value=float(monthly_df["account_value"].iloc[-1]),
            total_contributions=float(monthly_df["contributions"].iloc[-1]),
            total_gains=float(monthly_df["gains"].iloc[-1]),
            cagr=fund_config.cagr,
            net_cagr=max(net_cagr, 0.0),
            purchasing_power=float(monthly_df["purchasing_power"].iloc[-1]),
        )

    return {"paths": results, "summaries": summaries}


@app.post("/simulate", response_model=SimulationResponse)
async def simulate(request: SimulationRequest) -> SimulationResponse:
    try:
        result = perform_simulations(request)
        return SimulationResponse(**result)
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
