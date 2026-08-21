from fastapi.testclient import TestClient

from app.main import app
from app.services.anomaly_service import AnomalyService
from app.services.risk_engine import calculate_risk

client = TestClient(app)


def test_health():
    response = client.get("/")
    assert response.status_code == 200
    assert response.json()["status"] == "running"
    assert response.json()["data_mode"] == "trained_real_dataset"


def test_summary_and_projects():
    projects = client.get("/projects")
    summary = client.get("/analytics/summary")
    assert projects.status_code == 200
    assert summary.status_code == 200
    assert summary.json()["total_projects"] >= len(projects.json()) > 0
    assert summary.json()["dataset"]["records"] == summary.json()["total_projects"]
    assert summary.json()["dataset"]["license"] == "ODbL-1.0"


def test_prediction_contains_every_signal():
    project_id = client.get("/projects?limit=1").json()[0]["id"]
    response = client.get(f"/prediction/project/{project_id}")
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
    assert body["limitations"]
    assert body["source"]["original_portal"] == "https://mplads.gov.in/"


def test_portfolio_prediction_covers_all_projects_and_is_sorted():
    projects = client.get("/projects?limit=500").json()
    response = client.get("/prediction/portfolio")
    assert response.status_code == 200
    predictions = response.json()
    assert len(predictions) == len(projects)
    scores = [item["risk_score"] for item in predictions]
    assert scores == sorted(scores, reverse=True)


def test_real_data_search_and_provenance():
    project = client.get("/projects?limit=1").json()[0]
    response = client.get("/projects", params={"search": project["state"], "limit": 10})
    provenance = client.get("/analytics/provenance")
    assert response.status_code == 200
    assert response.json()
    assert provenance.status_code == 200
    assert provenance.json()["dataset"]["sha256"]
    assert provenance.json()["models"]["ensemble"]["fraud_label_available"] is False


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
