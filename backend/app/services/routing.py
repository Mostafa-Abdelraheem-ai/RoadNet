from __future__ import annotations

from abc import ABC, abstractmethod
from math import sqrt

import httpx

from app.core.config import settings
from app.models.report import Report
from app.schemas.route import Coordinate, RouteRecommendationResponse, RouteSummary


class RoutingProvider(ABC):
    @abstractmethod
    async def get_routes(self, origin: Coordinate, destination: Coordinate) -> list[RouteSummary]:
        raise NotImplementedError


class MockRoutingProvider(RoutingProvider):
    async def get_routes(self, origin: Coordinate, destination: Coordinate) -> list[RouteSummary]:
        base_distance = sqrt((origin.lat - destination.lat) ** 2 + (origin.lng - destination.lng) ** 2) * 111
        direct = [[origin.lng, origin.lat], [destination.lng, destination.lat]]
        arc = [
            [origin.lng, origin.lat],
            [(origin.lng + destination.lng) / 2 + 0.02, (origin.lat + destination.lat) / 2 + 0.01],
            [destination.lng, destination.lat],
        ]
        return [
            RouteSummary(
                provider="mock",
                eta_minutes=max(int(base_distance * 2.3), 8),
                distance_km=round(base_distance, 1),
                geometry=direct,
                hazard_counts={},
                enforcement_zone_warnings=0,
                safety_score=0.7,
            ),
            RouteSummary(
                provider="mock",
                eta_minutes=max(int(base_distance * 2.6), 10),
                distance_km=round(base_distance * 1.08, 1),
                geometry=arc,
                hazard_counts={},
                enforcement_zone_warnings=0,
                safety_score=0.82,
            ),
        ]


class MapboxRoutingProvider(RoutingProvider):
    async def get_routes(self, origin: Coordinate, destination: Coordinate) -> list[RouteSummary]:
        url = (
            f"{settings.mapbox_directions_base_url}/"
            f"{origin.lng},{origin.lat};{destination.lng},{destination.lat}"
        )
        params = {"alternatives": "true", "geometries": "geojson", "overview": "full", "access_token": settings.mapbox_token}
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.get(url, params=params)
            response.raise_for_status()
            payload = response.json()

        routes: list[RouteSummary] = []
        for route in payload.get("routes", []):
            routes.append(
                RouteSummary(
                    provider="mapbox",
                    eta_minutes=max(int(route["duration"] / 60), 1),
                    distance_km=round(route["distance"] / 1000, 1),
                    geometry=route["geometry"]["coordinates"],
                    hazard_counts={},
                    enforcement_zone_warnings=0,
                    safety_score=0.75,
                )
            )
        return routes


class RoutingService:
    def __init__(self) -> None:
        self.provider: RoutingProvider = MapboxRoutingProvider() if settings.mapbox_token else MockRoutingProvider()

    async def recommend(
        self,
        origin: Coordinate,
        destination: Coordinate,
        preference: str,
        active_reports: list[Report],
        enforcement_zone_count: int,
    ) -> RouteRecommendationResponse:
        routes = await self.provider.get_routes(origin, destination)
        for route in routes:
            hazard_counts: dict[str, int] = {}
            safety_penalty = 0
            for report in active_reports:
                hazard_counts[report.category.value] = hazard_counts.get(report.category.value, 0) + 1
                safety_penalty += report.severity
            route.hazard_counts = hazard_counts
            route.enforcement_zone_warnings = enforcement_zone_count
            route.safety_score = round(max(0.1, 1 - ((safety_penalty * 0.03) + enforcement_zone_count * 0.04)), 2)

        def route_sort_key(route: RouteSummary):
            if preference == "safest":
                return (-route.safety_score, route.eta_minutes)
            if preference == "fastest":
                return (route.eta_minutes, -route.safety_score)
            return ((route.eta_minutes * 0.6) - (route.safety_score * 10), route.eta_minutes)

        ranked = sorted(routes, key=route_sort_key)
        return RouteRecommendationResponse(recommended_route=ranked[0], alternative_routes=ranked[1:])

