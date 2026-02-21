# Makefile for Compounding Visualizer

.PHONY: help test test-backend test-frontend build build-backend build-frontend dev clean

help:
	@echo "Available commands:"
	@echo "  make test           - Run backend and frontend tests in parallel"
	@echo "  make build          - Build Docker containers using Docker Compose"
	@echo "  make dev            - Start the development stack with hot-reloading"
	@echo "  make clean          - Remove Docker artifacts and caches"

test:
	@echo "Running all tests..."
	@(make test-backend & make test-frontend & wait)

test-backend:
	@echo "Running Pytest..."
	PYTHONPATH=backend pytest tests

test-frontend:
	@echo "Running Vitest..."
	cd frontend && npm test -- --run

build:
	@echo "Building Docker containers..."
	docker compose build

dev:
	@echo "Launching development stack..."
	docker compose up --build

clean:
	@echo "Cleaning up..."
	docker compose down --remove-orphans
	find . -type d -name "__pycache__" -exec rm -rf {} +
	rm -rf frontend/dist
	rm -rf backend/.pytest_cache
