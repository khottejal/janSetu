from app.dto.ai_perception_dto import DeptCode, ScaleType, SeverityType

BASELINE_HOURS = {
    "DS": {"CRITICAL": 4, "HIGH": 8, "MEDIUM": 18, "LOW": 36},
    "EL": {"CRITICAL": 2, "HIGH": 12, "MEDIUM": 24, "LOW": 48},
    "SW": {"CRITICAL": 6, "HIGH": 12, "MEDIUM": 12, "LOW": 24},
    "WS": {"CRITICAL": 6, "HIGH": 24, "MEDIUM": 36, "LOW": 48},
    "RD": {"CRITICAL": 12, "HIGH": 48, "MEDIUM": 72, "LOW": 96},
    "EN": {"CRITICAL": 12, "HIGH": 48, "MEDIUM": 72, "LOW": 120},
}

SCALE_MULT = {
    "SMALL": 0.75,
    "MEDIUM": 1.0,
    "LARGE_INFRA": 6.0,
}


def predict_resolution_hours(
    dept: DeptCode, severity: SeverityType, scale: ScaleType
) -> int:
    base = BASELINE_HOURS.get(dept, {}).get(severity, 48)
    hours = round(base * SCALE_MULT.get(scale, 1.0))
    return max(2, min(480, hours))
