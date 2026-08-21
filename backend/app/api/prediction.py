from fastapi import APIRouter, HTTPException

from app.services.model_registry import get_project, get_projects

router = APIRouter(tags=["prediction"])


def _risk_name(score: float) -> str:
    return "HIGH" if score >= 70 else "MEDIUM" if score >= 40 else "LOW"


def predict_project_risk(project_id: str):
    project = get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    cost_score = project["cost_risk_score"]
    delay_score = project["delay_probability"] * 100
    duplicate_score = project["duplicate_similarity"] * 100
    approval_score = project["approval_risk_score"]
    recommendation = (
        "Prioritise source-record and field verification"
        if project["risk_level"] == "HIGH"
        else "Schedule targeted record verification"
        if project["risk_level"] == "MEDIUM"
        else "Continue routine monitoring"
    )

    return {
        "project_id": project_id,
        "project_name": project["name"],
        "risk_score": project["risk_score"],
        "risk_level": project["risk_level"],
        "signals": {
            "cost_anomaly": {
                "score": cost_score,
                "risk": _risk_name(cost_score),
                "allocation_lakh": project["allocation_amount_lakh"],
                "expected_peer_allocation_lakh": project["expected_cost_lakh"],
                "deviation_percentage": project["cost_variance_pct"],
                "method": "trained peer-allocation regression residual percentile",
            },
            "delay_prediction": {
                "score": round(delay_score, 2),
                "risk": _risk_name(delay_score),
                "delay_probability": project["delay_probability"],
                "method": "trained public-record non-completion proxy",
            },
            "duplicate_work": {
                "score": round(duplicate_score, 2),
                "risk": _risk_name(duplicate_score),
                "duplicate_probability": project["duplicate_similarity"],
                "flag": project["duplicate_similarity"] >= 0.85,
                "comparison_scope": "same constituency with location proximity weighting",
                "method": "trained TF-IDF nearest-neighbour index",
            },
            "compliance": {
                "score": approval_score,
                "risk": _risk_name(approval_score),
                "approval_status": project["approval_status"],
                "method": "transparent authority-status policy rule",
            },
        },
        "factors": project["anomalies"],
        "recommendation": recommendation,
        "limitations": [
            "The public dataset contains no adjudicated fraud labels.",
            "Delivery risk uses a documented non-completion proxy, not a verified delay outcome.",
            "The score prioritises review and does not establish wrongdoing.",
        ],
        "source": project["source"],
    }


@router.get("/project/{project_id}")
def predict_project(project_id: str):
    return predict_project_risk(project_id)


@router.get("/portfolio")
def predict_portfolio():
    return [predict_project_risk(project["id"]) for project in get_projects()]
