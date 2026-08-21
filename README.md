# MPLADS AI Guardian

**SIH 2026 · SIH260102**

A real-data decision-support system for prioritising MPLADS record and field verification using trained allocation, delivery-risk and duplicate-work signals.

## What the MVP demonstrates

- Portfolio dashboard with risk distribution and priority works
- Trained peer-allocation outlier model
- Trained delivery-risk proxy model
- Trained local duplicate-description index
- Explainable weighted risk score
- FastAPI endpoints for projects, analytics and per-project prediction
- React/Vite dashboard connected to the API, with demo fallback data
- PostgreSQL/PostGIS-oriented schema starter and ML prototype modules

## Run locally

### Train the models from pinned real data

The training command downloads a checksum-verified, ODbL-licensed work-level
dataset derived from the official MPLADS portal, trains all three models, and
writes runtime artifacts locally:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m ml_training.train_all_models
```

See [`backend/data/DATA_PROVENANCE.md`](backend/data/DATA_PROVENANCE.md) for
source lineage, license, label definitions, and limitations.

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

> The records are real public MPLADS data, but the public source contains no
> adjudicated fraud labels. Model scores prioritise human verification and must
> not be interpreted as findings of fraud or wrongdoing.
