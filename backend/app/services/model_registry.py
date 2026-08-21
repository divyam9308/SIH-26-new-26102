"""Read trained-model outputs and dataset provenance for API serving."""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path


BACKEND_DIR = Path(__file__).resolve().parents[2]
PROCESSED_PROJECTS = BACKEND_DIR / "data" / "processed" / "scored_projects.json"
TRAINING_METADATA = BACKEND_DIR / "data" / "models" / "training_metadata.json"


class ModelArtifactsUnavailable(RuntimeError):
    pass


def _read_json(path: Path):
    if not path.exists():
        raise ModelArtifactsUnavailable(
            "Real-data model artifacts are missing. Run: "
            "cd backend && .venv/bin/python -m ml_training.train_all_models"
        )
    with path.open(encoding="utf-8") as handle:
        return json.load(handle)


@lru_cache(maxsize=1)
def get_projects() -> list[dict]:
    return _read_json(PROCESSED_PROJECTS)


@lru_cache(maxsize=1)
def get_metadata() -> dict:
    return _read_json(TRAINING_METADATA)


def get_project(project_id: str) -> dict | None:
    return next((project for project in get_projects() if project["id"] == project_id), None)


def clear_registry_cache() -> None:
    get_projects.cache_clear()
    get_metadata.cache_clear()
