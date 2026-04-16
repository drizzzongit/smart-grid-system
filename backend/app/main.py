import os
import sys
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger

from app.api.routes import health, predict, forecast, grid, sdg, train
from app.models.registry import ModelRegistry
from app.utils.logger import setup_logger

# Configure loguru
setup_logger()

# Path to artifacts
ARTIFACTS_DIR = os.path.join(os.path.dirname(__file__), "..", "artifacts")
os.makedirs(ARTIFACTS_DIR, exist_ok=True)

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan: startup and shutdown."""
    logger.info("🚀 Smart Grid Analytics API starting up...")
    # Initialize model registry and attempt to load existing models
    registry = ModelRegistry(artifacts_dir=ARTIFACTS_DIR)
    app.state.registry = registry
    loaded = registry.load_all()
    if loaded:
        logger.info(f"✅ Loaded {len(loaded)} model(s) from artifacts: {loaded}")
    else:
        logger.warning("⚠️  No trained models found. Use POST /api/v1/train to train models.")
    yield
    logger.info("🛑 Smart Grid Analytics API shutting down...")


app = FastAPI(
    title="Smart Grid Analytics & Forecasting System",
    description=(
        "Production-grade energy forecasting platform supporting SDG 7 (Affordable and Clean Energy). "
        "Includes ML pipeline, grid health analytics, and SDG impact scoring."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
API_PREFIX = "/api/v1"
app.include_router(health.router,   prefix=API_PREFIX, tags=["Health"])
app.include_router(train.router,    prefix=API_PREFIX, tags=["Training"])
app.include_router(predict.router,  prefix=API_PREFIX, tags=["Prediction"])
app.include_router(forecast.router, prefix=API_PREFIX, tags=["Forecast"])
app.include_router(grid.router,     prefix=API_PREFIX, tags=["Grid Analytics"])
app.include_router(sdg.router,      prefix=API_PREFIX, tags=["SDG 7 Metrics"])


@app.get("/", tags=["Root"])
async def root():
    return {
        "status": "success",
        "data": {
            "name": "Smart Grid Analytics & Forecasting System",
            "version": "1.0.0",
            "sdg": "SDG 7 – Affordable and Clean Energy",
            "docs": "/docs",
        },
        "message": None,
    }
