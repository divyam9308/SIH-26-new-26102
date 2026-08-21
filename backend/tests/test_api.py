from fastapi.testclient import TestClient

from app.main import app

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


def test_prediction():
    response = client.get("/prediction/project/MPL-DEL-1042")
    assert response.status_code == 200
    assert 0 <= response.json()["risk_score"] <= 100
