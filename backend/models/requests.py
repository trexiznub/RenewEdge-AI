"""Request bodies for the API."""
from typing import Optional

from pydantic import BaseModel, Field


class CopilotRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=1000)


class SettingsUpdate(BaseModel):
    tariff_inr_per_kwh: Optional[float] = None
    emission_factor_t_per_mwh: Optional[float] = None
