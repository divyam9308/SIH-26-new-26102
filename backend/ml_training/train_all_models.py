"""Reproducible training pipeline for real MPLADS work records.

The source dataset is an ODbL-licensed, work-level mirror generated from the
Government of India MPLADS portal. The source is pinned to a Git commit and a
SHA-256 digest so a training run cannot silently change underneath us.

There are no adjudicated fraud labels in this public dataset. Accordingly this
pipeline trains three decision-support signals and never a "fraud classifier":

* expected allocation regression -> peer cost outlier score
* delayed/non-complete proxy classification -> delivery review score
* TF-IDF nearest-neighbour index -> duplicate-description similarity
"""

from __future__ import annotations

import hashlib
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request, urlopen

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.metrics import (
    balanced_accuracy_score,
    mean_absolute_error,
    r2_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split
from sklearn.neighbors import NearestNeighbors
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler


BACKEND_DIR = Path(__file__).resolve().parents[1]
RAW_DIR = BACKEND_DIR / "data" / "raw"
MODEL_DIR = BACKEND_DIR / "data" / "models"
PROCESSED_DIR = BACKEND_DIR / "data" / "processed"
DATASET = RAW_DIR / "MPLADS.csv"

SOURCE_COMMIT = "607d6f3eb99ceadba12619f3bbb9ff6e06d52ae5"
SOURCE_URL = (
    "https://raw.githubusercontent.com/Vonter/india-mplads-works/"
    f"{SOURCE_COMMIT}/csv/MPLADS.csv"
)
SOURCE_REPOSITORY = "https://github.com/Vonter/india-mplads-works"
ORIGINAL_PORTAL = "https://mplads.gov.in/"
EXPECTED_SHA256 = "aa1d0b7c9c6bbe014a1af772a22ab3dc0a6eb24d043695060abaa0f94333e413"

STATE_COORDINATES = {
    "Andhra Pradesh": (252, 327), "Arunachal Pradesh": (408, 124), "Assam": (384, 155),
    "Bihar": (293, 166), "Chhattisgarh": (239, 234), "Delhi": (174, 119),
    "Goa": (151, 319), "Gujarat": (104, 214), "Haryana": (166, 115),
    "Himachal Pradesh": (179, 74), "Jammu And Kashmir": (153, 44), "Jharkhand": (290, 211),
    "Karnataka": (188, 354), "Kerala": (185, 406), "Madhya Pradesh": (192, 215),
    "Maharashtra": (174, 269), "Manipur": (418, 174), "Meghalaya": (366, 165),
    "Mizoram": (405, 199), "Nagaland": (416, 151), "Odisha": (280, 250),
    "Punjab": (152, 88), "Rajasthan": (142, 160), "Sikkim": (322, 132),
    "Tamil Nadu": (222, 395), "Telangana": (224, 296), "Tripura": (382, 190),
    "Uttar Pradesh": (221, 145), "Uttarakhand": (214, 96), "West Bengal": (318, 215),
}


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def download_dataset(force: bool = False) -> None:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    if DATASET.exists() and not force and sha256(DATASET) == EXPECTED_SHA256:
        return

    request = Request(SOURCE_URL, headers={"User-Agent": "Nirikshan-MPLADS-Research/1.0"})
    temporary = DATASET.with_suffix(".csv.download")
    with urlopen(request, timeout=120) as response, temporary.open("wb") as output:
        while chunk := response.read(1024 * 1024):
            output.write(chunk)

    actual_hash = sha256(temporary)
    if actual_hash != EXPECTED_SHA256:
        temporary.unlink(missing_ok=True)
        raise RuntimeError(
            f"Dataset checksum mismatch: expected {EXPECTED_SHA256}, got {actual_hash}"
        )
    temporary.replace(DATASET)


def normalise_text(value: str) -> str:
    text = re.sub(r"^\s*NA\s*-\s*", "", str(value), flags=re.IGNORECASE)
    return re.sub(r"\s+", " ", text).strip()


def sector_for(work: str) -> str:
    text = work.lower()
    rules = [
        ("Water & Sanitation", ("water", "drain", "sanitation", "toilet", "sewer")),
        ("Roads & Bridges", ("road", "bridge", "pathway", "culvert", "street")),
        ("Education", ("school", "college", "classroom", "library", "education")),
        ("Public Health", ("hospital", "health", "medical", "ambulance", "clinic")),
        ("Renewable Energy", ("solar", "renewable", "street light")),
        ("Community Assets", ("community", "hall", "sports", "playground", "cremation")),
    ]
    return next((label for label, words in rules if any(word in text for word in words)), "Public Infrastructure")


def clean_dataset(raw: pd.DataFrame) -> pd.DataFrame:
    frame = raw.copy()
    frame.columns = [column.strip() for column in frame.columns]
    frame["work_text"] = frame["WORK"].fillna("").map(normalise_text)
    frame["allocation_rupees"] = pd.to_numeric(frame["ALLOCATION AMOUNT"], errors="coerce")
    frame["recommended_date"] = pd.to_datetime(frame["RECOMMENDED DATE"], errors="coerce")
    frame["state"] = frame["STATE"].fillna("Not specified").str.strip().str.title()
    frame["category"] = frame["CATEGORY"].fillna("Not specified").str.strip()
    frame["house"] = frame["HOUSE"].fillna("Not specified").str.strip()
    frame["status"] = frame["STATUS"].fillna("Status unavailable").str.strip()
    frame["approval"] = frame["IDA APPROVAL"].fillna("Approval unavailable").str.strip()
    frame = frame[
        frame["work_text"].ne("")
        & frame["allocation_rupees"].gt(0)
        & frame["recommended_date"].notna()
    ].drop_duplicates().reset_index(drop=True)
    snapshot_date = frame["recommended_date"].max()
    frame["age_days"] = (snapshot_date - frame["recommended_date"]).dt.days.clip(lower=0)
    frame["log_amount"] = np.log1p(frame["allocation_rupees"])
    frame["delay_proxy"] = (
        frame["status"].str.lower().isin({"unsanctioned", "ongoing"})
        & frame["age_days"].ge(180)
    ).astype(int)
    return frame


def make_cost_pipeline() -> Pipeline:
    features = ColumnTransformer(
        [
            ("work", TfidfVectorizer(min_df=3, max_features=6500, ngram_range=(1, 2), sublinear_tf=True), "work_text"),
            ("category", OneHotEncoder(handle_unknown="ignore"), ["state", "category", "house"]),
        ]
    )
    return Pipeline([("features", features), ("model", Ridge(alpha=4.0, solver="lsqr"))])


def make_delay_pipeline() -> Pipeline:
    features = ColumnTransformer(
        [
            ("work", TfidfVectorizer(min_df=4, max_features=4500, ngram_range=(1, 2), sublinear_tf=True), "work_text"),
            ("category", OneHotEncoder(handle_unknown="ignore"), ["state", "category", "house", "approval"]),
            ("numeric", StandardScaler(), ["log_amount", "age_days"]),
        ]
    )
    return Pipeline([
        ("features", features),
        ("model", LogisticRegression(max_iter=350, class_weight="balanced", solver="liblinear")),
    ])


def percentile_scores(values: np.ndarray) -> np.ndarray:
    order = np.argsort(values, kind="mergesort")
    ranks = np.empty_like(order, dtype=float)
    ranks[order] = np.arange(len(values), dtype=float)
    return np.round((ranks / max(len(values) - 1, 1)) * 100, 2)


def project_id(row: pd.Series) -> str:
    identity = "|".join([
        row["work_text"], row["state"], str(row.get("CONSTITUENCY", "")),
        str(row.get("VILLAGE", "")), str(row["recommended_date"].date()),
        str(row.get("MP NAME", "")), str(row["allocation_rupees"]),
        str(row.name),
    ])
    return f"MPL-{hashlib.sha1(identity.encode('utf-8')).hexdigest()[:10].upper()}"


def location_for(row: pd.Series) -> str:
    for column in ("CITY", "VILLAGE", "BLOCK", "CONSTITUENCY"):
        value = row.get(column)
        if pd.notna(value) and str(value).strip():
            return str(value).strip().title()
    return row["state"]


def risk_factors(row: pd.Series) -> list[str]:
    factors = []
    if row["cost_risk_score"] >= 75:
        direction = "above" if row["allocation_rupees"] > row["expected_cost_rupees"] else "below"
        factors.append(f"Allocation is materially {direction} the modelled peer expectation")
    if row["delay_probability"] >= 0.65:
        factors.append("Status and elapsed time indicate elevated non-completion risk")
    if row["duplicate_similarity"] >= 0.85:
        factors.append("Highly similar work description appears elsewhere in the register")
    if row["approval"].lower() == "action pending":
        factors.append("Implementing district authority action is pending")
    return factors


def serialise_project(row: pd.Series, snapshot_date: pd.Timestamp) -> dict:
    state = row["state"]
    x, y = STATE_COORDINATES.get(state, (235, 210))
    status = row["status"]
    workflow_progress = {
        "Completed": 100, "Ongoing": 55, "Sanctioned": 20, "Unsanctioned": 0,
    }.get(status, 0)
    expected_lakh = row["expected_cost_rupees"] / 100_000
    allocation_lakh = row["allocation_rupees"] / 100_000
    variance = ((row["allocation_rupees"] - row["expected_cost_rupees"]) / max(row["expected_cost_rupees"], 1)) * 100
    factors = risk_factors(row)
    return {
        "id": project_id(row),
        "name": row["work_text"],
        "district": location_for(row),
        "state": state,
        "sector": sector_for(row["work_text"]),
        "category": row["category"],
        "constituency": str(row.get("CONSTITUENCY", "Not specified")).strip(),
        "mp_name": str(row.get("MP NAME", "Not specified")).strip(),
        "house": row["house"],
        "officer": str(row.get("IDA", "Implementing District Authority")).replace("_IDA", "").strip(),
        "sanctioned_cost_lakh": round(allocation_lakh, 2),
        "reported_cost_lakh": round(allocation_lakh, 2),
        "allocation_amount_lakh": round(allocation_lakh, 2),
        "expected_cost_lakh": round(expected_lakh, 2),
        "cost_variance_pct": round(variance, 1),
        "cost_risk_score": round(float(row["cost_risk_score"]), 2),
        "progress_pct": workflow_progress,
        "progress_basis": "workflow_status_proxy",
        "status": status,
        "approval_status": row["approval"],
        "delay_probability": round(float(row["delay_probability"]), 4),
        "duplicate_similarity": round(float(row["duplicate_similarity"]), 4),
        "approval_risk_score": round(float(row["approval_risk_score"]), 2),
        "risk_score": round(float(row["risk_score"]), 2),
        "risk_level": row["risk_level"],
        "anomalies": factors,
        "recommended_date": row["recommended_date"].strftime("%d %b %Y"),
        "sanctioned_date": row["recommended_date"].strftime("%d %b %Y"),
        "target_date": "Not published",
        "last_updated": snapshot_date.strftime("%d %b %Y"),
        "funds_released_pct": None,
        "map": {"x": x, "y": y},
        "source": {
            "name": "MPLADS official-portal work register mirror",
            "url": SOURCE_REPOSITORY,
            "original_portal": ORIGINAL_PORTAL,
            "license": "ODbL-1.0",
        },
    }


def train(force_download: bool = False) -> dict:
    download_dataset(force=force_download)
    raw = pd.read_csv(DATASET, sep=";", low_memory=False)
    frame = clean_dataset(raw)
    snapshot_date = frame["recommended_date"].max()
    train_frame, test_frame = train_test_split(frame, test_size=0.2, random_state=42)

    cost_model = make_cost_pipeline()
    cost_model.fit(train_frame, train_frame["log_amount"])
    cost_test_log = cost_model.predict(test_frame)
    cost_test_rupees = np.expm1(cost_test_log).clip(min=0)
    cost_metrics = {
        "mae_lakh": round(mean_absolute_error(test_frame["allocation_rupees"], cost_test_rupees) / 100_000, 3),
        "median_absolute_percentage_error": round(float(np.median(np.abs(cost_test_rupees - test_frame["allocation_rupees"].to_numpy()) / test_frame["allocation_rupees"].to_numpy())), 4),
        "r2_log_amount": round(r2_score(test_frame["log_amount"], cost_test_log), 4),
    }
    cost_model.fit(frame, frame["log_amount"])
    expected_cost = np.expm1(cost_model.predict(frame)).clip(min=1)
    cost_residual = np.abs(frame["log_amount"].to_numpy() - np.log1p(expected_cost))
    frame["expected_cost_rupees"] = expected_cost
    frame["cost_risk_score"] = percentile_scores(cost_residual)

    delay_model = make_delay_pipeline()
    delay_model.fit(train_frame, train_frame["delay_proxy"])
    delay_test_probability = delay_model.predict_proba(test_frame)[:, 1]
    delay_test_prediction = (delay_test_probability >= 0.5).astype(int)
    delay_metrics = {
        "roc_auc": round(roc_auc_score(test_frame["delay_proxy"], delay_test_probability), 4),
        "balanced_accuracy": round(balanced_accuracy_score(test_frame["delay_proxy"], delay_test_prediction), 4),
        "positive_rate": round(float(frame["delay_proxy"].mean()), 4),
        "label_definition": "Not completed and at least 180 days since recommendation at dataset snapshot",
    }
    delay_model.fit(frame, frame["delay_proxy"])
    frame["delay_probability"] = delay_model.predict_proba(frame)[:, 1]
    frame.loc[frame["status"].str.lower().eq("completed"), "delay_probability"] *= 0.15

    normalised = frame["work_text"].str.lower().str.replace(r"[^a-z0-9 ]+", " ", regex=True).str.replace(r"\s+", " ", regex=True).str.strip()
    unique_texts = pd.Series(normalised.unique())
    duplicate_vectorizer = TfidfVectorizer(min_df=2, max_features=8000, ngram_range=(1, 2), sublinear_tf=True)
    duplicate_matrix = duplicate_vectorizer.fit_transform(unique_texts)
    all_description_matrix = duplicate_vectorizer.transform(normalised)
    local_similarity = np.zeros(len(frame), dtype=float)
    for indices in frame.groupby(["state", "CONSTITUENCY"], dropna=False).indices.values():
        if len(indices) < 2:
            continue
        local_matrix = all_description_matrix[indices]
        neighbours = NearestNeighbors(n_neighbors=2, metric="cosine", algorithm="brute", n_jobs=-1).fit(local_matrix)
        distances, neighbour_positions = neighbours.kneighbors(local_matrix)
        for local_position, global_index in enumerate(indices):
            neighbour_index = indices[neighbour_positions[local_position, 1]]
            row = frame.iloc[global_index]
            neighbour = frame.iloc[neighbour_index]
            same_village = (
                pd.notna(row.get("VILLAGE")) and str(row.get("VILLAGE")).strip()
                and str(row.get("VILLAGE")).strip().casefold() == str(neighbour.get("VILLAGE", "")).strip().casefold()
            )
            same_city = (
                pd.notna(row.get("CITY")) and str(row.get("CITY")).strip()
                and str(row.get("CITY")).strip().casefold() == str(neighbour.get("CITY", "")).strip().casefold()
            )
            same_block = (
                pd.notna(row.get("BLOCK")) and str(row.get("BLOCK")).strip()
                and str(row.get("BLOCK")).strip().casefold() == str(neighbour.get("BLOCK", "")).strip().casefold()
            )
            location_weight = 1.0 if same_village or same_city else 0.78 if same_block else 0.35
            local_similarity[global_index] = np.clip(1 - distances[local_position, 1], 0, 1) * location_weight
    frame["duplicate_similarity"] = local_similarity
    duplicate_metrics = {
        "high_similarity_within_constituency_rate": round(float((local_similarity >= 0.85).mean()), 4),
        "unique_descriptions": int(len(unique_texts)),
        "median_nearest_similarity_within_constituency": round(float(np.median(local_similarity)), 4),
        "comparison_scope": "same constituency with village, city, or block proximity weighting",
    }

    frame["approval_risk_score"] = frame["approval"].map({
        "Action Pending": 70.0, "Rejected by IDA": 25.0, "Approved by IDA": 8.0,
    }).fillna(45.0)
    frame["risk_score"] = (
        frame["cost_risk_score"] * 0.35
        + frame["delay_probability"] * 100 * 0.35
        + frame["duplicate_similarity"] * 100 * 0.20
        + frame["approval_risk_score"] * 0.10
    ).clip(0, 100)
    frame["risk_level"] = np.select(
        [frame["risk_score"].ge(75), frame["risk_score"].ge(50)],
        ["HIGH", "MEDIUM"],
        default="LOW",
    )

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(cost_model, MODEL_DIR / "cost_allocation_model.joblib", compress=3)
    joblib.dump(delay_model, MODEL_DIR / "delivery_risk_model.joblib", compress=3)
    joblib.dump(
        {"vectorizer": duplicate_vectorizer, "matrix": duplicate_matrix, "texts": unique_texts.tolist()},
        MODEL_DIR / "duplicate_similarity_index.joblib",
        compress=3,
    )

    ranked = frame.sort_values("risk_score", ascending=False)
    projects = [serialise_project(row, snapshot_date) for _, row in ranked.head(500).iterrows()]
    with (PROCESSED_DIR / "scored_projects.json").open("w", encoding="utf-8") as handle:
        json.dump(projects, handle, ensure_ascii=False, separators=(",", ":"))

    trend = []
    monthly = frame.assign(month=frame["recommended_date"].dt.to_period("M").astype(str)).groupby("month")
    for month, group in monthly:
        trend.append({
            "week": month,
            "cost": int(group["cost_risk_score"].ge(75).sum()),
            "delay": int(group["delay_probability"].ge(0.65).sum()),
            "duplicate": int(group["duplicate_similarity"].ge(0.85).sum()),
        })

    metadata = {
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "dataset": {
            "records": int(len(frame)),
            "raw_records": int(len(raw)),
            "snapshot_date": snapshot_date.date().isoformat(),
            "date_min": frame["recommended_date"].min().date().isoformat(),
            "date_max": snapshot_date.date().isoformat(),
            "states": int(frame["state"].nunique()),
            "constituencies": int(frame["CONSTITUENCY"].nunique()),
            "sha256": sha256(DATASET),
            "source_url": SOURCE_URL,
            "source_repository": SOURCE_REPOSITORY,
            "original_portal": ORIGINAL_PORTAL,
            "source_commit": SOURCE_COMMIT,
            "license": "ODbL-1.0",
        },
        "models": {
            "cost_allocation": cost_metrics,
            "delivery_proxy": delay_metrics,
            "duplicate_similarity": duplicate_metrics,
            "ensemble": {
                "type": "transparent policy-weighted prioritisation score",
                "weights": {"cost": 0.35, "delivery": 0.35, "duplicate": 0.20, "approval": 0.10},
                "fraud_label_available": False,
            },
        },
        "summary": {
            "total_projects": int(len(frame)),
            "high_risk_projects": int(frame["risk_level"].eq("HIGH").sum()),
            "cost_anomalies": int(frame["cost_risk_score"].ge(75).sum()),
            "likely_delayed_projects": int(frame["delay_probability"].ge(0.65).sum()),
            "duplicate_work_alerts": int(frame["duplicate_similarity"].ge(0.85).sum()),
            "average_risk_score": round(float(frame["risk_score"].mean()), 1),
            "risk_distribution": [
                {"level": level, "count": int(frame["risk_level"].eq(level).sum())}
                for level in ("HIGH", "MEDIUM", "LOW")
            ],
            "signal_trend": trend,
        },
    }
    with (MODEL_DIR / "training_metadata.json").open("w", encoding="utf-8") as handle:
        json.dump(metadata, handle, indent=2)
    return metadata


if __name__ == "__main__":
    result = train()
    print(json.dumps(result, indent=2))
