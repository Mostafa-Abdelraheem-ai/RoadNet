from functools import lru_cache
from typing import List

from pydantic import Field, computed_field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "RoadNet Cairo"
    api_v1_prefix: str = "/api/v1"
    environment: str = "development"
    secret_key: str = "change-me"
    jwt_algorithm: str = "HS256"
    access_token_minutes: int = 30
    refresh_token_minutes: int = 60 * 24 * 14
    database_url: str = "postgresql+psycopg2://postgres:postgres@postgres:5432/roadnet"
    redis_url: str = "redis://redis:6379/0"
    mapbox_token: str = ""
    mapbox_directions_base_url: str = "https://api.mapbox.com/directions/v5/mapbox/driving"
    cors_origins: List[str] = Field(
        default_factory=lambda: ["http://localhost:5173", "http://localhost:4173", "http://localhost"]
    )
    default_search_radius_meters: int = 3000
    report_rate_limit_per_hour: int = 20
    vote_rate_limit_per_hour: int = 60
    cairo_center_lat: float = 30.0444
    cairo_center_lng: float = 31.2357
    route_corridor_meters: int = 500
    default_demo_password: str = "RoadNet123!"
    seed_demo_data: bool = True

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", case_sensitive=False)

    @computed_field
    @property
    def sync_database_url(self) -> str:
        return self.database_url


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
