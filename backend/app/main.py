from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import analytics, prediction, projects

app = FastAPI(
    title="MPLADS AI Guardian",
    version="0.2.0",
    description="AI-assisted risk monitoring prototype for MPLADS works.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(projects.router, prefix="/projects")
app.include_router(prediction.router, prefix="/prediction")
app.include_router(analytics.router, prefix="/analytics")


@app.get("/")
def health():
    return {"status": "running", "project": "SIH260102 MPLADS AI Guardian"}
