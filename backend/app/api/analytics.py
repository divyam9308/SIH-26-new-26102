from fastapi import APIRouter

from app.services.model_registry import get_metadata

router = APIRouter(tags=["analytics"])


@router.get("/summary")
def analytics_summary():
    metadata = get_metadata()
    return {**metadata["summary"], "dataset": metadata["dataset"], "models": metadata["models"]}


@router.get("/risk-distribution")
def risk_distribution():
    return get_metadata()["summary"]["risk_distribution"]


@router.get("/provenance")
def data_provenance():
    metadata = get_metadata()
    return {"dataset": metadata["dataset"], "trained_at": metadata["trained_at"], "models": metadata["models"]}
