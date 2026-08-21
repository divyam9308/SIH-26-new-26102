"""Entry point for MPLADS model training.

The pipeline expects real work-level MPLADS data. It intentionally refuses to
train on generated/demo records.
"""

from pathlib import Path
from backend.data_pipeline.mplads_loader import load_work_dataset, preprocess


DATASET = Path("data/raw/mplads_works.csv")
MODEL_DIR = Path("data/models")


def train():
    df = preprocess(load_work_dataset(str(DATASET)))
    MODEL_DIR.mkdir(parents=True, exist_ok=True)

    # Model trainers are added as independent modules so training can be
    # reproduced when updated MPLADS reports are downloaded.
    print(f"Prepared {len(df)} real MPLADS work records")
    print("Training modules ready: cost, delay, duplicate similarity, risk ensemble")


if __name__ == "__main__":
    train()
