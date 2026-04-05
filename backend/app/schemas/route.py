from pydantic import BaseModel, Field

from app.models.enums import RoutePreference


class Coordinate(BaseModel):
    lat: float = Field(ge=-90, le=90)
    lng: float = Field(ge=-180, le=180)


class RouteRequest(BaseModel):
    origin: Coordinate
    destination: Coordinate
    preference: RoutePreference = RoutePreference.balanced


class RouteSummary(BaseModel):
    provider: str
    eta_minutes: int
    distance_km: float
    geometry: list[list[float]]
    hazard_counts: dict[str, int]
    enforcement_zone_warnings: int
    safety_score: float


class RouteRecommendationResponse(BaseModel):
    recommended_route: RouteSummary
    alternative_routes: list[RouteSummary]

