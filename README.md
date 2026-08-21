# MPLADS AI Guardian

**SIH 2026 · SIH260102**

A web-based decision-support prototype for prioritising MPLADS project inspections using cost anomaly, delay, duplicate-work and compliance signals.

## What the MVP demonstrates

- Portfolio dashboard with risk distribution and priority works
- Cost anomaly and delay-risk signals
- Similar/duplicate work signal support
- Explainable weighted risk score
- FastAPI endpoints for projects, analytics and per-project prediction
- React/Vite dashboard connected to the API, with demo fallback data
- PostgreSQL/PostGIS-oriented schema starter and ML prototype modules

## Run locally

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

API: `http://localhost:8000` · Swagger: `http://localhost:8000/docs`

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Dashboard: `http://localhost:5173`. Vite proxies `/api/*` to the local FastAPI server.

## Validate

```bash
cd backend && pytest -q
cd frontend && npm run build
```

## Architecture

- Frontend: React + Vite + Recharts
- Backend: FastAPI
- AI/ML: scikit-learn prototype modules; scoring logic is kept explainable for demo/auditability
- Database: PostgreSQL/PostGIS schema starter

> This repository is a hackathon MVP. Demo risk values and records are synthetic and must not be interpreted as real MPLADS findings.
