from fastapi import APIRouter, Request, HTTPException
from loguru import logger

from app.schemas.predict import PredictInput, BatchPredictInput
from app.services.prediction_service import predict_all_models, predict_batch
from app.utils.response import success_response, error_response

router = APIRouter()


@router.post("/predict")
async def predict_single(request: Request, payload: PredictInput):
    """Run single-record prediction through all trained models."""
    registry = request.app.state.registry
    if not registry.is_trained():
        return error_response(
            "No trained models available. Please train models first via POST /api/v1/train.",
            status_code=503,
        )
    try:
        result = predict_all_models(registry, payload)
        return success_response(result)
    except Exception as exc:
        logger.error(f"Prediction error: {exc}")
        return error_response(str(exc), status_code=500)


@router.post("/predict/batch")
async def predict_batch_endpoint(request: Request, payload: BatchPredictInput):
    """Run batch predictions through all trained models."""
    registry = request.app.state.registry
    if not registry.is_trained():
        return error_response(
            "No trained models available. Please train models first.",
            status_code=503,
        )
    if len(payload.records) > 1000:
        return error_response("Batch size limited to 1000 records.", status_code=400)
    try:
        results = predict_batch(registry, payload.records)
        return success_response({"count": len(results), "predictions": results})
    except Exception as exc:
        logger.error(f"Batch prediction error: {exc}")
        return error_response(str(exc), status_code=500)


@router.get("/predict/feature-importance")
async def get_feature_importance(request: Request):
    """Return feature importance from tree-based models."""
    registry = request.app.state.registry
    if not registry.is_trained():
        return error_response("No trained models available.", status_code=503)

    fi = registry.get_feature_importance()
    metadata = registry.get_metadata()

    # Build a sorted list for the best model
    best = registry.get_best_model_name() or "xgboost"
    best_fi = fi.get(best, {})
    sorted_fi = sorted(best_fi.items(), key=lambda x: x[1], reverse=True)

    return success_response({
        "best_model": best,
        "feature_importance": {
            name: dict(sorted(vals.items(), key=lambda x: x[1], reverse=True))
            for name, vals in fi.items()
        },
        "top_features": [{"feature": k, "importance": round(v, 6)} for k, v in sorted_fi[:15]],
    })
