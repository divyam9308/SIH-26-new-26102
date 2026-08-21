from fastapi.testclient import TestClient

from app.main import app
from app.services.anomaly_service import AnomalyService
from app.services.risk_engine import calculate_risk

client = TestClient(app)


def test_health():
    response = client.get("/")
    assert response.status_code == 200
    assert response.json()["status"] == "running"


def test_summary_and_projects():
    projects = client.get("/projects")
    summary = client.get("/analytics/summary")
    assert projects.status_code == 200
    assert summary.status_code == 200
    assert summary.json()["total_projects"] == len(projects.json())


def test_prediction_contains_every_signal():
    response = client.get("/prediction/project/MPL-DEL-1042")
    assert response.status_code == 200
    body = response.json()
    assert 0 <= body["risk_score"] <= 100
    assert body["risk_level"] in {"LOW", "MEDIUM", "HIGH"}
    assert set(body["signals"]) == {
        "cost_anomaly",
        "delay_prediction",
        "duplicate_work",
        "compliance",
    }
    assert body["recommendation"]


def test_portfolio_prediction_covers_all_projects_and_is_sorted():
    projects = client.get("/projects").json()
    response = client.get("/prediction/portfolio")
    assert response.status_code == 200
    predictions = response.json()
    assert len(predictions) == len(projects)
    scores = [item["risk_score"] for item in predictions]
    assert scores == sorted(scores, reverse=True)


def test_missing_project_returns_404():
    response = client.get("/prediction/project/DOES-NOT-EXIST")
    assert response.status_code == 404


def test_cost_anomaly_thresholds():
    service = AnomalyService()
    assert service.analyze_cost(100, 125)["risk"] == "HIGH"
    assert service.analyze_cost(100, 105)["risk"] == "NORMAL"
    assert service.analyze_cost(0, 10)["risk"] == "UNKNOWN"


def test_delay_prediction_thresholds():
    service = AnomalyService()
    assert service.analyze_delay(0.8)["risk"] == "HIGH"
    assert service.analyze_delay(0.5)["risk"] == "MEDIUM"
    assert service.analyze_delay(0.1)["risk"] == "LOW"


def test_duplicate_detection_accepts_fraction_and_percentage():
    service = AnomalyService()
    assert service.detect_duplicate_work(0.8)["flag"] is True
    assert service.detect_duplicate_work(80)["flag"] is True
    assert service.detect_duplicate_work(0.2)["flag"] is False


def test_risk_scoring_boundaries():
    assert calculate_risk(100, 100, 100, 100) == {
        "risk_score": 100.0,
        "risk_level": "HIGH",
    }
    assert calculate_risk(0, 0, 0, 0) == {
        "risk_score": 0.0,
        "risk_level": "LOW",
    }
