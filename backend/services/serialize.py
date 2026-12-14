"""Convert pandas / numpy results into JSON-safe Python (NaN -> null, Timestamp -> ISO date)."""
import datetime as dt
import math

import numpy as np
import pandas as pd


def to_py(obj):
    if obj is None or obj is pd.NaT:
        return None
    if isinstance(obj, dict):
        return {str(k): to_py(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple, set)):
        return [to_py(v) for v in obj]
    if isinstance(obj, pd.DataFrame):
        return to_py(obj.to_dict(orient="records"))
    if isinstance(obj, pd.Series):
        return to_py(obj.tolist())
    if isinstance(obj, pd.Timestamp):
        return obj.strftime("%Y-%m-%d") if obj == obj.normalize() else obj.isoformat()
    if isinstance(obj, (dt.datetime, dt.date)):
        return obj.isoformat()
    if isinstance(obj, (np.bool_, bool)):
        return bool(obj)
    if isinstance(obj, (np.integer,)):
        return int(obj)
    if isinstance(obj, (float, np.floating)):
        f = float(obj)
        return None if math.isnan(f) or math.isinf(f) else round(f, 4)
    if isinstance(obj, (int, str)):
        return obj
    return str(obj)


def json_response(data, status_code: int = 200):
    from fastapi.responses import JSONResponse

    return JSONResponse(to_py(data), status_code=status_code)
