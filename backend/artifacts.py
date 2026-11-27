from hashlib import file_digest, sha256
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DB = ROOT / "backend" / "rice_ne.sqlite3"
MANIFEST = ROOT / "models" / "manifest.json"
FORECAST_CSV = ROOT / "outputs" / "forecast_2026_A0_reproducible.csv"
NESTED_METRICS_CSV = ROOT / "outputs" / "nested_summary_A0_A3.csv"
EXPORTS = (FORECAST_CSV, NESTED_METRICS_CSV)
SOURCE_FILES = (
    "ml_ready_all_rows.csv",
    "forecast_2026_district_previous_snapshot.csv",
    "district_observed_clean.csv",
    "rice_with_chirps.csv",
    "nested_predictions_A0_A3.csv",
    "nested_summary_A0_A3.csv",
    "nested_metrics_by_year_A0_A3.csv",
)


def file_sha256(path):
    with path.open("rb") as stream:
        return file_digest(stream, "sha256").hexdigest()


def data_release(source_release, root=ROOT):
    paths = (*EXPORTS, DB, ROOT / "models/A0_production.joblib", ROOT / "models/A0_yield.joblib")
    relative_paths = [path.relative_to(ROOT).as_posix() for path in paths]
    hashes = {path: file_sha256(root / path) for path in relative_paths}
    release_id = sha256("\n".join(hashes.values()).encode("ascii")).hexdigest()
    return {"id": release_id, "source_release": source_release, "sha256": hashes}


def export_key(path, manifest):
    digest = manifest["data_release"]["sha256"][path.relative_to(ROOT).as_posix()]
    return f"exports/{digest}/{path.name}"
