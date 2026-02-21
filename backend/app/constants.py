"""Constants for the Compounding Visualizer."""

import os

# Time Constants
DAYS_PER_YEAR = 365
MONTHS_PER_YEAR = 12
DEFAULT_YEARS = 20
MAX_YEARS = 1000

# Top-up Constants
DEFAULT_TOPUP_AMOUNT = 500.0
DEFAULT_TOPUP_FREQUENCY_DAYS = 30

# API Defaults
DEFAULT_CAGR = 0.10
DEFAULT_ANNUAL_FEE_UITF = 0.015
DEFAULT_UPFRONT_FEE_FOREIGN = 0.006
DEFAULT_ANNUAL_FEE_FOREIGN = 0.0003
DEFAULT_INFLATION = 0.03

# Environment Overrides
API_PORT = int(os.getenv("API_PORT", 8000))
API_HOST = os.getenv("API_HOST", "0.0.0.0")
DEBUG = os.getenv("DEBUG", "False").lower() == "true"
