"""Read-only analytics endpoints that power every dashboard page."""
from typing import Optional

from fastapi import APIRouter, Query

from analytics import esg, financial, fleet, maintenance, operations, weather
from services.serialize import json_response

router = APIRouter(tags=["analytics"])


@router.get("/fleet/overview")
def fleet_overview():
    return json_response(fleet.overview())


@router.get("/fleet/sites")
def fleet_sites():
    return json_response(fleet.sites())


@router.get("/fleet/turbines")
def fleet_turbines():
    return json_response(fleet.turbine_table())


@router.get("/operations")
def ops(days: int = Query(30, ge=7, le=365)):
    return json_response(operations.operations(days))


@router.get("/maintenance")
def maint():
    return json_response(maintenance.maintenance())


@router.get("/financial")
def fin():
    return json_response(financial.financial())


@router.get("/esg")
def esg_report():
    return json_response(esg.esg())


@router.get("/weather")
def weather_report(site: Optional[str] = None):
    return json_response(weather.weather(site))
