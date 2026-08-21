"""MPLADS real data ingestion utilities.

Loads work-level MPLADS datasets exported from official reports or compatible CSV
sources. No synthetic records are created here.
"""

from pathlib import Path
import pandas as pd

REQUIRED_COLUMNS = {
    "work_id",
    "work_name",
    "work_status",
    "expenditure",
}


def load_work_dataset(path: str) -> pd.DataFrame:
    file_path = Path(path)
    if not file_path.exists():
        raise FileNotFoundError(f"Dataset not found: {file_path}")

    if file_path.suffix.lower() == ".csv":
        df = pd.read_csv(file_path)
    elif file_path.suffix.lower() in {".xlsx", ".xls"}:
        df = pd.read_excel(file_path)
    else:
        raise ValueError("Supported formats are CSV and Excel")

    missing = REQUIRED_COLUMNS - set(df.columns)
    if missing:
        raise ValueError(f"Missing required MPLADS columns: {sorted(missing)}")

    return df


def preprocess(df: pd.DataFrame) -> pd.DataFrame:
    result = df.copy()
    result["work_name"] = result["work_name"].fillna("").astype(str)
    result["expenditure"] = pd.to_numeric(result["expenditure"], errors="coerce").fillna(0)
    result = result.drop_duplicates(subset=["work_id"])
    return result
