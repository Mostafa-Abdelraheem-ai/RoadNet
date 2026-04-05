import pytest

from app.schemas.route import Coordinate
from app.services.routing import RoutingService


@pytest.mark.asyncio
async def test_routing_service_returns_recommendation() -> None:
    service = RoutingService()
    response = await service.recommend(
        origin=Coordinate(lat=30.0444, lng=31.2357),
        destination=Coordinate(lat=30.0280, lng=31.4913),
        preference="balanced",
        active_reports=[],
        enforcement_zone_count=1,
    )

    assert response.recommended_route.eta_minutes > 0
    assert response.recommended_route.distance_km > 0
    assert response.recommended_route.enforcement_zone_warnings == 1

