from pydantic import BaseModel

from app.models.enums import ReportStatus


class ModerateReportRequest(BaseModel):
    status: ReportStatus
    reason: str | None = None


class AnalyticsOverview(BaseModel):
    total_reports: int
    active_reports: int
    flagged_reports: int
    average_confidence: float
    total_users: int
    top_contributors: list[dict]
    category_distribution: dict[str, int]


class HotspotRead(BaseModel):
    latitude: float
    longitude: float
    incident_count: int
    dominant_category: str
