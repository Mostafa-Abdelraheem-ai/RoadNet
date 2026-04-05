from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.v1.auth import router as auth_router
from app.api.v1.reports import router as reports_router
from app.core.config import settings
from app.core.logging import configure_logging
from app.utils.seed_demo import seed_demo_data
from app.websockets.manager import manager


@asynccontextmanager
async def lifespan(_: FastAPI):
    configure_logging()
    if settings.seed_demo_data and settings.environment != "test":
        try:
            seed_demo_data()
        except Exception:  # noqa: BLE001
            pass
    yield


app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    lifespan=lifespan,
    openapi_tags=[
        {"name": "Auth", "description": "Authentication and current user endpoints"},
        {"name": "Reports", "description": "Road report CRUD and community actions"},
        {"name": "Routing", "description": "Safety-aware route recommendations"},
        {"name": "Notifications", "description": "In-app notifications"},
        {"name": "Admin", "description": "Moderation and analytics endpoints"},
    ],
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router, prefix=settings.api_v1_prefix)
app.include_router(reports_router, prefix=settings.api_v1_prefix)


@app.exception_handler(Exception)
async def unhandled_exception_handler(_, exc: Exception):
    return JSONResponse(status_code=500, content={"detail": str(exc)})


@app.get("/health", tags=["System"])
def health() -> dict[str, str]:
    return {"status": "ok", "service": settings.app_name}


@app.websocket("/ws/reports/live")
async def websocket_reports_live(websocket: WebSocket) -> None:
    channel = websocket.query_params.get("channel", "reports_live")
    await manager.connect(channel, websocket)
    try:
        while True:
            message = await websocket.receive_json()
            if message.get("type") == "ping":
                await websocket.send_json({"type": "pong"})
    except WebSocketDisconnect:
        manager.disconnect(channel, websocket)
