from fastapi import APIRouter, HTTPException

from app.services.demo_data import PROJECTS
from app.services.risk_engine import calculate_risk

router = APIRouter(tags=["prediction"])


@router.get("/project/{project_id}")
def predict_project_risk(project_id: str):
    project = next((item for item in PROJECTS if item["id"] == project_id), None)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    sanctioned = max(project["sanctioned_cost_lakh"], 1)
    cost_deviation = max(project["reported_cost_lakh"] - sanctioned, 0) / sanctioned
    cost_score = min(cost_deviation * 300, 100)
    delay_score = project["delay_probability"] * 100
    duplicate_score = project["duplicate_similarity"] * 100
    compliance_score = min(len(project["anomalies"]) * 30, 100)
    result = calculate_risk(cost_score, delay_score, duplicate_score, compliance_score)

    return {
        "project_id": project_id,
        **result,
        "signals": {
            "cost_score": round(cost_score, 2),
            "delay_score": round(delay_score, 2),
            "duplicate_score": round(duplicate_score, 2),
            "compliance_score": round(compliance_score, 2),
        },
        "factors": project["anomalies"],
    }
