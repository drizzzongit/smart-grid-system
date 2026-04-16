from typing import Any, Optional
from fastapi.responses import JSONResponse


def success_response(data: Any, message: Optional[str] = None, status_code: int = 200) -> dict:
    """Return a standardised success response."""
    return JSONResponse(
        status_code=status_code,
        content={
            "status": "success",
            "data": data,
            "message": message,
        },
    )


def error_response(message: str, data: Any = None, status_code: int = 400) -> dict:
    """Return a standardised error response."""
    return JSONResponse(
        status_code=status_code,
        content={
            "status": "error",
            "data": data,
            "message": message,
        },
    )
