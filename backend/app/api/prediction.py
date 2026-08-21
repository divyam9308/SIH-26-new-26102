from fastapi import APIRouter, HTTPException

from app.services.anomaly_service import AnomalyService
from app.services.demo_data import PROJECTS
from app.services.risk_engine import calculate_risk

router = APIRouter(tags=["prediction"])
anomaly_service = AnomalyService()


def _get_project(project_id: str):
    project = next((item for item in PROJECTS if item["id"] == project_id), None)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.get("/project/{project_id}")
def predict_project_risk(project_id: str):
    project = _get_project(project_id)

    cost = anomaly_service.analyze_cost(
        project["sanctioned_cost_lakh"], project["reported_cost_lakh"]
    )
    delay = anomaly_service.analyze_delay(project["delay_probability"])
    duplicate = anomaly_service.detect_duplicate_work(project["duplicate_similarity"])
    compliance_score = min(len(project["anomalies"]) * 30, 100)

    result = calculate_risk(
        cost["score"], delay["score"], duplicate["score"], compliance_score
    )

    factors = list(project["anomalies"])
    if duplicate["flag"] and not any("duplicate" in factor.lower() for factor in factors):
        factors.append("Possible duplicate or highly similar work detected")

    recommendation = (
        "Immediate field/financial review recommended"
        if result["risk_level"] == "HIGH"
        else "Schedule targeted verification"
        if result["risk_level"] == "MEDIUM"
        else "Continue routine monitoring"
    )

    return {
        "project_id": project_id,
        "project_name": project["name"],
        **result,
        "signals": {
            "cost_anomaly": cost,
            "delay_prediction": delay,
            "duplicate_work": duplicate,
            "compliance": {
                "score": round(compliance_score, 2),
                "flags": len(project["anomalies"]),
            },
        },
        "factors": factors,
        "recommendation": recommendation,
    }


@router.get("/portfolio")
def predict_portfolio():
    predictions = [predict_project_risk(project["id"]) for project in PROJECTS]
    return sorted(predictions, key=lambda item: item["risk_score"], reverse=True)
