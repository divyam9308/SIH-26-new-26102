from fastapi import APIRouter

from app.services.demo_data import PROJECTS

router = APIRouter(tags=["analytics"])


@router.get("/summary")
def analytics_summary():
    total = len(PROJECTS)
    high_risk = sum(project["risk_level"] == "HIGH" for project in PROJECTS)
    anomalies = sum(len(project["anomalies"]) for project in PROJECTS)
    avg_risk = round(sum(project["risk_score"] for project in PROJECTS) / total, 1) if total else 0
    delayed = sum(project["delay_probability"] >= 0.6 for project in PROJECTS)

    return {
        "total_projects": total,
        "high_risk_projects": high_risk,
        "anomalies_detected": anomalies,
        "average_risk_score": avg_risk,
        "likely_delayed_projects": delayed,
    }


@router.get("/risk-distribution")
def risk_distribution():
    levels = {"LOW": 0, "MEDIUM": 0, "HIGH": 0}
    for project in PROJECTS:
        levels[project["risk_level"]] += 1
    return [{"name": key.title(), "value": value} for key, value in levels.items()]
