# Compounding Visualizer

A sophisticated compound interest visualization tool that enables users to compare multiple investment paths with different fee structures, accounting for inflation and purchasing power.

## Features

- **Vectorized Simulations**: High-performance 1,000-year (max) daily simulations powered by NumPy on the backend.
- **Dynamic Multiple Funds**: Compare two or more investment strategies side-by-side.
- **Support for Diverse Fee Structures**:
  - **PH UITF/Mutual Fund Style**: Annual management fees applied daily.
  - **Foreign Investment Style**: Upfront fees (e.g., brokerage commissions) plus annual expense ratios.
- **Inflation & Real Returns**:
  - **Contribution Escalator**: Optionally increase your top-ups annually to match inflation.
  - **Purchasing Power Analysis**: Visualizes both nominal account value and real purchasing power (inflation-adjusted).
- **Interactive Visualization**: Interactive line charts with tooltips and customizable parameters.
- **Responsive UI**: Built with modern web technologies for a seamless experience across devices.

## Tech Stack

### Backend
- **FastAPI**: Modern, high-performance web framework for Python.
- **NumPy**: Vectorized calculations for simulation speed.
- **Pandas**: Efficient data manipulation and resampling (daily to monthly).
- **Pydantic**: Robust data validation and settings management.

### Frontend
- **React (Vite)**: Fast development and build toolchain.
- **TypeScript**: Type safety for complex simulation logic.
- **TanStack Query (React Query)**: Efficient server state management and caching.
- **Recharts**: Composible charting library for React.
- **Tailwind CSS + Shadcn/UI**: Modern styling and accessible component library.

## Project Structure

```text
compounding_visualizer/
├── backend/                # Python FastAPI Backend
│   ├── app/
│   │   ├── main.py        # FastAPI entry point & routes
│   │   ├── simulation.py  # Core simulation logic & strategies
│   │   ├── resampling.py  # Logic to downsample daily data to monthly
│   │   ├── api.py         # Pydantic models for API requests/responses
│   │   └── constants.py   # Shared simulation constants
│   ├── Dockerfile         # Backend containerization
│   └── requirements.txt   # Python dependencies
├── frontend/               # React Frontend
│   ├── src/
│   │   ├── components/    # Reusable UI components (Shadcn/UI)
│   │   ├── hooks/         # Custom hooks (useSimulation)
│   │   ├── services/      # Core business logic (API, Local Simulation, Resampler)
│   │   ├── types/         # TypeScript interfaces & types
│   │   ├── App.tsx        # Main application layout & UI
│   │   └── main.tsx       # Entry point
│   ├── Dockerfile         # Frontend containerization & Nginx config
│   ├── nginx.conf         # Nginx proxy configuration
│   └── package.json       # Node.js dependencies
├── tests/                  # Backend unit tests (Pytest)
├── docker-compose.yml      # Orchestrates backend & frontend
├── Makefile                # Automation commands for dev, build, & test
└── README.md               # Project documentation
```

## Quick Start

### Prerequisites
- Docker & Docker Compose
- (Optional) Python 3.12+ (for local backend development)
- (Optional) Node.js 24+ (for local frontend development)

### Development Mode

The easiest way to get started is using Docker through the provided `Makefile`.

```bash
# Build and start the entire stack (Frontend: port 3000, Backend: port 8000)
make dev
```

### Running Tests

```bash
# Run both backend (Pytest) and frontend (Vitest) tests
make test

# Run specific tests
make test-backend
make test-frontend
```

## API Endpoints

The backend provides a RESTful API for running simulations:

- `GET /health`: Health check endpoint.
- `POST /simulate`: Main simulation endpoint.
  - **Input**: `SimulationRequest` (JSON)
  - **Output**: `SimulationResponse` (JSON) including path data and summary statistics.

## License

This project is licensed under the MIT License.
