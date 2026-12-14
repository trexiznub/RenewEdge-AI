"""Dataset contracts: what a client file must contain."""
from dataclasses import dataclass, field
from typing import Optional



@dataclass(frozen=True)
class DatasetSpec:
    name: str
    label: str
    description: str
    required: list
    optional: list
    dates: list = field(default_factory=list)
    numbers: list = field(default_factory=list)
    primary_date: Optional[str] = None
    required_dataset: bool = True
    aliases: dict = field(default_factory=dict)  # canonical column -> accepted alternative headers
    example: list = field(default_factory=list)

    @property
    def columns(self) -> list:
        return self.required + self.optional

    @property
    def strings(self) -> list:
        return [c for c in self.columns if c not in self.dates and c not in self.numbers]


SPECS: dict = {
    "turbines": DatasetSpec(
        name="turbines", label="Turbine register",
        description="One row per turbine: site, manufacturer and rated capacity. Add latitude/longitude to place sites on the map.",
        required=["turbine_id", "site", "manufacturer", "capacity_mw"],
        optional=["state", "latitude", "longitude", "model", "commissioned_date"],
        dates=["commissioned_date"], numbers=["capacity_mw", "latitude", "longitude"],
        aliases={
            "turbine_id": ["turbine", "turbine_no", "turbine_name", "wtg_id", "wtg", "asset_id", "unit_id", "location_no"],
            "site": ["site_name", "wind_farm", "windfarm", "plant", "plant_name", "project"],
            "manufacturer": ["oem", "make", "vendor", "turbine_make"],
            "capacity_mw": ["rated_capacity_mw", "capacity", "rated_power_mw", "mw"],
            "latitude": ["lat"], "longitude": ["lon", "lng", "long"],
            "commissioned_date": ["commissioning_date", "cod", "install_date"],
        },
        example=[
            {"turbine_id": "KA-T01", "site": "Karnataka Wind Farm", "state": "Karnataka", "latitude": 14.23, "longitude": 76.40,
             "manufacturer": "Vestas", "model": "V150-4.2", "capacity_mw": 4.2, "commissioned_date": "2020-04-15"},
            {"turbine_id": "KA-T02", "site": "Karnataka Wind Farm", "state": "Karnataka", "latitude": 14.25, "longitude": 76.38,
             "manufacturer": "Vestas", "model": "V150-4.2", "capacity_mw": 4.2, "commissioned_date": "2020-04-15"},
        ],
    ),
    "generation": DatasetSpec(
        name="generation", label="Generation & SCADA",
        description="Daily (or finer) readings per turbine: energy, wind speed, gearbox temperature, downtime. Sub-daily rows are aggregated to days automatically.",
        required=["date", "turbine_id", "energy_mwh"],
        optional=["wind_speed_ms", "gearbox_temp_c", "downtime_hours"],
        dates=["date"], numbers=["energy_mwh", "wind_speed_ms", "gearbox_temp_c", "downtime_hours"], primary_date="date",
        aliases={
            "date": ["timestamp", "datetime", "date_time", "day", "reading_date"],
            "turbine_id": ["turbine", "turbine_no", "turbine_name", "wtg_id", "wtg", "asset_id", "unit_id", "location_no"],
            "energy_mwh": ["energy", "generation", "generation_mwh", "energy_generated_mwh", "net_generation_mwh", "mwh"],
            "wind_speed_ms": ["wind_speed", "windspeed", "wind_speed_m_s", "avg_wind_speed", "ws"],
            "gearbox_temp_c": ["gearbox_temp", "gearbox_temperature", "gearbox_oil_temp_c", "gearbox_oil_temperature"],
            "downtime_hours": ["downtime", "downtime_hrs", "outage_hours", "outage_hrs", "stop_hours"],
        },
        example=[
            {"date": "2026-10-06", "turbine_id": "KA-T01", "energy_mwh": 31.4, "wind_speed_ms": 7.9, "gearbox_temp_c": 61.2, "downtime_hours": 0},
            {"date": "2026-10-07", "turbine_id": "KA-T01", "energy_mwh": 28.1, "wind_speed_ms": 7.2, "gearbox_temp_c": 60.4, "downtime_hours": 1.5},
        ],
    ),
    "maintenance": DatasetSpec(
        name="maintenance", label="Maintenance jobs",
        description="Work orders: planned and reactive jobs with status, priority, schedule and cost.",
        required=["turbine_id", "type", "status", "scheduled_date"],
        optional=["job_id", "priority", "completed_date", "cost_inr", "technician", "description"],
        dates=["scheduled_date", "completed_date"], numbers=["cost_inr"], primary_date="scheduled_date",
        aliases={
            "turbine_id": ["turbine", "turbine_no", "wtg_id", "wtg", "asset_id", "unit_id"],
            "type": ["job_type", "work_type", "maintenance_type", "category"],
            "status": ["job_status", "state", "wo_status"],
            "scheduled_date": ["planned_date", "due_date", "start_date", "scheduled"],
            "job_id": ["work_order", "work_order_id", "wo", "wo_id", "ticket_id"],
            "priority": ["severity", "urgency"],
            "completed_date": ["closed_date", "end_date", "completion_date", "done_date"],
            "cost_inr": ["cost", "total_cost", "cost_rs", "amount"],
            "technician": ["assigned_to", "engineer", "crew", "owner"],
            "description": ["notes", "details", "summary", "fault"],
        },
        example=[
            {"job_id": "WO-2001", "turbine_id": "KA-T01", "type": "Preventive", "status": "Open", "priority": "Low",
             "scheduled_date": "2026-10-20", "completed_date": "", "cost_inr": "", "technician": "A. Rao", "description": "Scheduled preventive service"},
            {"job_id": "WO-2002", "turbine_id": "KA-T02", "type": "Corrective", "status": "Completed", "priority": "High",
             "scheduled_date": "2026-09-14", "completed_date": "2026-09-16", "cost_inr": 285000, "technician": "S. Iyer", "description": "Yaw motor replacement"},
        ],
    ),
    "weather": DatasetSpec(
        name="weather", label="Weather & forecast",
        description="Daily wind and weather per site. Rows dated after your latest generation day are treated as the forecast.",
        required=["date", "site", "wind_speed_ms"],
        optional=["wind_direction_deg", "temperature_c", "humidity_pct", "gust_ms"],
        dates=["date"], numbers=["wind_speed_ms", "wind_direction_deg", "temperature_c", "humidity_pct", "gust_ms"], primary_date="date",
        aliases={
            "date": ["timestamp", "datetime", "date_time", "day"],
            "site": ["site_name", "wind_farm", "windfarm", "plant", "location"],
            "wind_speed_ms": ["wind_speed", "windspeed", "wind_speed_m_s", "ws"],
            "wind_direction_deg": ["wind_direction", "wind_dir", "direction_deg", "wd"],
            "temperature_c": ["temperature", "temp_c", "temp", "ambient_temp_c"],
            "humidity_pct": ["humidity", "rh", "relative_humidity"],
            "gust_ms": ["gust", "wind_gust", "gust_speed", "max_wind_speed"],
        },
        example=[
            {"date": "2026-10-07", "site": "Karnataka Wind Farm", "wind_speed_ms": 7.4, "wind_direction_deg": 262, "temperature_c": 27.5, "humidity_pct": 58, "gust_ms": 10.1},
            {"date": "2026-10-08", "site": "Karnataka Wind Farm", "wind_speed_ms": 8.1, "wind_direction_deg": 258, "temperature_c": 28.0, "humidity_pct": 55, "gust_ms": 11.0},
        ],
    ),
    "esg": DatasetSpec(
        name="esg", label="ESG inputs (optional)",
        description="Monthly sustainability and safety inputs. Carbon avoided is calculated from generation; scope, water, waste and safety metrics need this file.",
        required=["month"],
        optional=["scope1_tco2e", "scope2_tco2e", "water_kl", "waste_t", "incidents", "recordable_incidents", "lost_time_injuries", "man_hours"],
        dates=["month"], numbers=["scope1_tco2e", "scope2_tco2e", "water_kl", "waste_t", "incidents", "recordable_incidents", "lost_time_injuries", "man_hours"],
        primary_date="month", required_dataset=False,
        aliases={
            "month": ["period", "reporting_month"],
            "scope1_tco2e": ["scope_1", "scope1", "scope_1_tco2e"], "scope2_tco2e": ["scope_2", "scope2", "scope_2_tco2e"],
            "water_kl": ["water_consumption_kl", "water"], "waste_t": ["waste_generated_t", "waste"],
            "incidents": ["safety_incidents", "total_incidents"], "recordable_incidents": ["recordables", "trir_incidents"],
            "lost_time_injuries": ["lti", "ltis"], "man_hours": ["manhours", "hours_worked", "total_hours"],
        },
        example=[
            {"month": "2026-09-01", "scope1_tco2e": 41.2, "scope2_tco2e": 98.5, "water_kl": 1320, "waste_t": 12.4, "incidents": 2,
             "recordable_incidents": 0, "lost_time_injuries": 0, "man_hours": 51800},
        ],
    ),
}
