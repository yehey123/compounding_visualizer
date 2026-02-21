"""
API Handlers for the Compounding Visualizer Backend.

Defines Pydantic models for request/response validation and FastAPI endpoints.
"""

from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

from .constants import (
    DEFAULT_CAGR,
    DEFAULT_ANNUAL_FEE_UITF,
    DEFAULT_YEARS,
    MAX_YEARS,
    DEFAULT_TOPUP_AMOUNT,
    DEFAULT_TOPUP_FREQUENCY_DAYS,
    DEFAULT_INFLATION,
)


class FundStrategyConfig(BaseModel):
    name: str = Field(..., description="Name of the fund")
    fund_type: str = Field(..., description="Type of fund: 'uitf' or 'foreign'")
    cagr: float = Field(default=DEFAULT_CAGR, ge=0, le=1)
    annual_fee_rate: float = Field(default=DEFAULT_ANNUAL_FEE_UITF, ge=0, le=1)
    upfront_fee_rate: float = Field(default=0.0, ge=0, le=1)


class SimulationRequest(BaseModel):
    initial_amount: float = Field(..., gt=0)
    topup_amount: float = Field(default=DEFAULT_TOPUP_AMOUNT, ge=0)
    topup_frequency_days: int = Field(default=DEFAULT_TOPUP_FREQUENCY_DAYS, gt=0)
    funds: List[FundStrategyConfig] = Field(..., min_items=1)
    years: int = Field(default=DEFAULT_YEARS, gt=0, le=MAX_YEARS)
    inflation_rate: float = Field(default=DEFAULT_INFLATION, ge=0, le=1)
    match_inflation: bool = Field(default=False, description="Whether to escalate contributions with inflation")


class FundSummary(BaseModel):
    final_value: float
    total_contributions: float
    total_gains: float
    cagr: float
    net_cagr: float
    purchasing_power: float


class SimulationResponse(BaseModel):
    paths: Dict[str, List[Dict[str, Any]]]
    summaries: Dict[str, FundSummary]


class HealthCheck(BaseModel):
    status: str
    version: str = "1.1.0"
