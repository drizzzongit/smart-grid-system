import os
from fastapi import APIRouter, Request, UploadFile, File, Form, HTTPException
from typing import Optional
from loguru import logger

from app.utils.response import success_response, error_response
from app.services.training_service import start_training, get_training_state

router = APIRouter()

DATA_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "..", "data", "raw")


@router.post("/train")
async def train_models(
    request: Request,
    epochs: int = Form(default=10),
    dataset_filename: Optional[str] = Form(default=None),
):
    """
    Start training all ML models in the background.
    Dataset must be present in backend/data/raw/ (CSV or Excel).
    """
    registry = request.app.state.registry
    result = start_training(
        registry=registry,
        data_dir=DATA_DIR,
        epochs=epochs,
        dataset_filename=dataset_filename,
    )

    if not result["started"]:
        return error_response(result["message"], data=result["state"], status_code=400)

    return success_response(result, message="Training job started.")


@router.post("/train/upload")
async def upload_and_train(
    request: Request,
    file: UploadFile = File(...),
    epochs: int = Form(default=10),
):
    """Upload a dataset file and immediately start training."""
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in (".csv", ".xlsx", ".xls"):
        return error_response("Only CSV and Excel files are supported.", status_code=400)

    os.makedirs(DATA_DIR, exist_ok=True)
    dest_path = os.path.join(DATA_DIR, file.filename)

    contents = await file.read()
    with open(dest_path, "wb") as f:
        f.write(contents)

    logger.info(f"Dataset uploaded: {file.filename} ({len(contents)} bytes)")

    registry = request.app.state.registry
    result = start_training(
        registry=registry,
        data_dir=DATA_DIR,
        epochs=epochs,
        dataset_filename=file.filename,
    )

    if not result["started"]:
        return error_response(result["message"], data=result["state"], status_code=400)

    return success_response(result, message="File uploaded and training started.")


@router.get("/train/status")
async def training_status():
    """Poll the current training job status."""
    return success_response(get_training_state())
