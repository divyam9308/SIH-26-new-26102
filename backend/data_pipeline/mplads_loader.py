"""MPLADS real data ingestion utilities.

Loads work-level MPLADS datasets exported from official reports or compatible CSV
sources. No synthetic records are created here.
"""

from pathlib import Path
import pandas as pd

REQUIRED_COLUMNS = {
    "MP NAME",
    "WORK",
    "STATE",
    "CONSTITUENCY",
    "RECOMMENDED DATE",
    "ALLOCATION AMOUNT",
    "STATUS",
}


def load_work_dataset(path: str) -> pd.DataFrame:
    file_path = Path(path)
    if not file_path.exists():
        raise FileNotFoundError(f"Dataset not found: {file_path}")

    if file_path.suffix.lower() == ".csv":
        df = pd.read_csv(file_path, sep=None, engine="python")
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
    result["WORK"] = result["WORK"].fillna("").astype(str).str.strip()
    result["ALLOCATION AMOUNT"] = pd.to_numeric(result["ALLOCATION AMOUNT"], errors="coerce")
    result["RECOMMENDED DATE"] = pd.to_datetime(result["RECOMMENDED DATE"], errors="coerce")
    result = result[
        result["WORK"].ne("")
        & result["ALLOCATION AMOUNT"].gt(0)
        & result["RECOMMENDED DATE"].notna()
    ].drop_duplicates()
    return result
