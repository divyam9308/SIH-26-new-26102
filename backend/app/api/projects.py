from fastapi import APIRouter, HTTPException

from app.services.demo_data import PROJECTS

router = APIRouter(tags=["projects"])


@router.get("/")
def list_projects():
    return PROJECTS


@router.get("/{project_id}")
def get_project(project_id: str):
    project = next((item for item in PROJECTS if item["id"] == project_id), None)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project
