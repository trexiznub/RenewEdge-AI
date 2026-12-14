"""Paths and user-adjustable business settings (tariff, grid emission factor)."""
import json
import os
from pathlib import Path
from threading import RLock

ROOT = Path(os.getenv("RENEWEDGE_ROOT", Path(__file__).resolve().parents[2]))
DATA_DIR = Path(os.getenv("RENEWEDGE_DATA_DIR", ROOT / "data"))
UPLOAD_DIR = DATA_DIR / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
SETTINGS_FILE = UPLOAD_DIR / "settings.json"
MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "50"))

DEFAULTS = {
    "tariff_inr_per_kwh": 3.2,          # realised tariff used for revenue and downtime-loss estimates
    "emission_factor_t_per_mwh": 0.716,  # grid emission factor for carbon-avoided; set to your applicable CEA value
}
_lock = RLock()


def get_settings() -> dict:
    with _lock:
        values = dict(DEFAULTS)
        if SETTINGS_FILE.exists():
            try:
                saved = json.loads(SETTINGS_FILE.read_text())
                values.update({k: float(v) for k, v in saved.items() if k in DEFAULTS})
            except (ValueError, OSError):
                pass
        return values


def update_settings(patch: dict) -> dict:
    with _lock:
        current = get_settings()
        for key, value in patch.items():
            if key in DEFAULTS and value is not None:
                value = float(value)
                if not 0 < value < 1000:
                    raise ValueError(f"{key} must be between 0 and 1000")
                current[key] = value
        SETTINGS_FILE.write_text(json.dumps(current))
        return current


def reset_settings() -> dict:
    with _lock:
        SETTINGS_FILE.unlink(missing_ok=True)
        return dict(DEFAULTS)
