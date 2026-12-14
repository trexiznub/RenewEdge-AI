"""AI endpoints: predictive insights and the natural-language Copilot."""
import os

from fastapi import APIRouter

from ai import copilot, predictor
from models.requests import CopilotRequest
from services.serialize import json_response

router = APIRouter(prefix="/ai", tags=["ai"])


@router.get("/insights")
def insights():
    return json_response(predictor.insights())


@router.get("/suggestions")
def suggestions():
    return json_response({"suggestions": copilot.SUGGESTIONS, "llm_enabled": bool(os.getenv("OPENAI_API_KEY"))})


@router.post("/copilot")
def ask(body: CopilotRequest):
    return json_response(copilot.answer(body.question))
