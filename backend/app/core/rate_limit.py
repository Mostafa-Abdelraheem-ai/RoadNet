from datetime import datetime, timezone

from fastapi import HTTPException, status
from redis import Redis

from app.core.config import settings


def get_redis_client() -> Redis:
    return Redis.from_url(settings.redis_url, decode_responses=True)


def enforce_rate_limit(redis_client: Redis, scope: str, actor_key: str, limit: int) -> None:
    hour_key = datetime.now(timezone.utc).strftime("%Y%m%d%H")
    key = f"ratelimit:{scope}:{actor_key}:{hour_key}"
    current = redis_client.incr(key)
    if current == 1:
        redis_client.expire(key, 3600)
    if current > limit:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Rate limit exceeded for {scope}",
        )

