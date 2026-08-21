from fastapi import APIRouter, HTTPException, Query

from app.services.model_registry import get_project as find_project
from app.services.model_registry import get_projects

router = APIRouter(tags=["projects"])


@router.get("/")
def list_projects(
    limit: int = Query(default=100, ge=1, le=500),
    risk_level: str | None = Query(default=None),
    search: str | None = Query(default=None),
):
    projects = get_projects()
    if risk_level:
        projects = [item for item in projects if item["risk_level"] == risk_level.upper()]
    if search:
        query = search.casefold()
        projects = [
            item for item in projects
            if query in " ".join([
                item["name"], item["id"], item["district"], item["state"], item["constituency"]
            ]).casefold()
        ]
    return projects[:limit]


@router.get("/{project_id}")
def get_project(project_id: str):
    project = find_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project
