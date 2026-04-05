from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.deps import get_current_admin, get_current_user, get_db_session
from app.core.rate_limit import enforce_rate_limit, get_redis_client
from app.models.comment import Comment
from app.models.enums import NotificationType, ReportStatus
from app.models.report import Report
from app.models.report_vote import ReportVote
from app.models.user import User
from app.repositories.report_repository import ReportRepository
from app.repositories.user_repository import UserRepository
from app.schemas.admin import AnalyticsOverview, HotspotRead, ModerateReportRequest
from app.schemas.comment import CommentCreate, CommentRead
from app.schemas.common import APIMessage, PaginatedResponse
from app.schemas.notification import NotificationRead
from app.schemas.report import (
    EnforcementZoneRead,
    NearbySearchParams,
    ReportCreate,
    ReportDetail,
    ReportRead,
    ReportUpdate,
    VoteCreate,
)
from app.schemas.route import RouteRecommendationResponse, RouteRequest
from app.services.ai import ClassifierService, ModerationAssistant
from app.services.audit import log_action
from app.services.confidence import ConfidenceEngine, ConfidenceInputs, calculate_expiry
from app.services.notifications import NotificationService
from app.services.reputation import ReputationService
from app.services.routing import RoutingService
from app.utils.geo import point_wkt
from app.websockets.manager import manager

router = APIRouter(tags=["Reports"])

confidence_engine = ConfidenceEngine()
reputation_service = ReputationService()
classifier_service = ClassifierService()
moderation_assistant = ModerationAssistant()
routing_service = RoutingService()


def _report_detail(repo: ReportRepository, report: Report) -> ReportDetail:
    breakdown = repo.vote_breakdown(report)
    return ReportDetail(
        **ReportRead.model_validate(report).model_dump(),
        comments=[CommentRead.model_validate(comment) for comment in report.comments],
        confirm_count=breakdown["confirm"],
        deny_count=breakdown["deny"],
        upvote_count=breakdown["upvote"],
        downvote_count=breakdown["downvote"],
    )


@router.post("/reports", response_model=ReportRead, status_code=status.HTTP_201_CREATED)
async def create_report(
    payload: ReportCreate,
    db: Session = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> ReportRead:
    redis_client = get_redis_client()
    enforce_rate_limit(redis_client, "report-create", str(current_user.id), settings.report_rate_limit_per_hour)
    moderation_result = moderation_assistant.review_report(payload.title, payload.description)
    classification = classifier_service.classify_report_text(payload.title, payload.description)
    report = Report(
        user_id=current_user.id,
        category=payload.category,
        title=payload.title,
        description=payload.description,
        latitude=payload.latitude,
        longitude=payload.longitude,
        geom=point_wkt(payload.longitude, payload.latitude),
        severity=payload.severity,
        confidence_score=0.55 if not moderation_result["flagged"] else 0.18,
        status=ReportStatus.flagged if moderation_result["flagged"] else ReportStatus.active,
        expires_at=calculate_expiry(payload.category),
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    report.user = current_user
    db.refresh(current_user)
    log_action(
        db,
        current_user.id,
        "report.created",
        "report",
        str(report.id),
        {"category_hint": classification.category_hint, "flagged": moderation_result["flagged"]},
    )
    await manager.broadcast(
        "reports_live",
        {"type": "report.created", "payload": ReportRead.model_validate(report).model_dump(mode="json")},
    )
    return ReportRead.model_validate(report)


@router.get("/reports", response_model=PaginatedResponse[ReportRead])
def list_reports(
    status_filter: ReportStatus | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db_session),
) -> PaginatedResponse[ReportRead]:
    repo = ReportRepository(db)
    reports = repo.list_reports(include_removed=False)
    if status_filter:
        reports = [report for report in reports if report.status == status_filter]
    items = [ReportRead.model_validate(report) for report in reports]
    return PaginatedResponse(items=items, total=len(items))


@router.get("/reports/nearby", response_model=PaginatedResponse[ReportRead])
def nearby_reports(lat: float, lng: float, radius: int = 3000, db: Session = Depends(get_db_session)) -> PaginatedResponse[ReportRead]:
    params = NearbySearchParams(lat=lat, lng=lng, radius=radius)
    repo = ReportRepository(db)
    reports = repo.nearby_reports(params.lat, params.lng, params.radius)
    items = [ReportRead.model_validate(report) for report in reports]
    return PaginatedResponse(items=items, total=len(items))


@router.get("/enforcement-zones/nearby", response_model=PaginatedResponse[EnforcementZoneRead])
def nearby_enforcement_zones(lat: float, lng: float, radius: int = 3000, db: Session = Depends(get_db_session)) -> PaginatedResponse[EnforcementZoneRead]:
    params = NearbySearchParams(lat=lat, lng=lng, radius=radius)
    repo = ReportRepository(db)
    zones = repo.nearby_enforcement_zones(params.lat, params.lng, params.radius)
    items = [EnforcementZoneRead.model_validate(zone) for zone in zones]
    return PaginatedResponse(items=items, total=len(items))


@router.get("/reports/{report_id}", response_model=ReportDetail)
def get_report(report_id: int, db: Session = Depends(get_db_session)) -> ReportDetail:
    repo = ReportRepository(db)
    report = repo.get(report_id)
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")
    return _report_detail(repo, report)


@router.patch("/reports/{report_id}", response_model=ReportRead)
async def update_report(
    report_id: int,
    payload: ReportUpdate,
    db: Session = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> ReportRead:
    report = db.get(Report, report_id)
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")
    if report.user_id != current_user.id and not current_user.is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not allowed")
    for field in ("title", "description", "severity", "status"):
        value = getattr(payload, field)
        if value is not None:
            setattr(report, field, value)
    db.add(report)
    db.commit()
    db.refresh(report)
    log_action(db, current_user.id, "report.updated", "report", str(report.id), payload.model_dump(exclude_none=True))
    await manager.broadcast("reports_live", {"type": "report.updated", "payload": ReportRead.model_validate(report).model_dump(mode="json")})
    return ReportRead.model_validate(report)


@router.delete("/reports/{report_id}", response_model=APIMessage)
async def delete_report(
    report_id: int,
    db: Session = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> APIMessage:
    report = db.get(Report, report_id)
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")
    if report.user_id != current_user.id and not current_user.is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not allowed")
    report.status = ReportStatus.removed
    db.add(report)
    db.commit()
    log_action(db, current_user.id, "report.removed", "report", str(report.id))
    await manager.broadcast("reports_live", {"type": "report.updated", "payload": ReportRead.model_validate(report).model_dump(mode="json")})
    return APIMessage(message="Report removed")


@router.post("/reports/{report_id}/vote", response_model=ReportDetail)
async def vote_report(
    report_id: int,
    payload: VoteCreate,
    db: Session = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> ReportDetail:
    redis_client = get_redis_client()
    enforce_rate_limit(redis_client, "report-vote", str(current_user.id), settings.vote_rate_limit_per_hour)
    repo = ReportRepository(db)
    report = repo.get(report_id)
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")
    vote = repo.get_vote(report_id, current_user.id)
    if vote:
        vote.vote_type = payload.vote_type
    else:
        vote = ReportVote(report_id=report_id, user_id=current_user.id, vote_type=payload.vote_type)
    db.add(vote)
    db.commit()
    db.refresh(report)

    nearby_supporting_reports = len([item for item in repo.nearby_reports(report.latitude, report.longitude, 400) if item.id != report.id and item.category == report.category])
    inputs = ConfidenceInputs(
        reporter_reputation=report.user.reputation_score,
        created_at=report.created_at,
        expires_at=report.expires_at,
        vote_counts=repo.vote_breakdown(report),
        corroborating_reports=nearby_supporting_reports,
    )
    previous_confidence = report.confidence_score
    report.confidence_score, report.status = confidence_engine.calculate(inputs)

    delta = report.confidence_score - previous_confidence
    if delta >= 0:
        reputation_service.reward_reporter(report.user, delta)
    else:
        reputation_service.penalize_reporter(report.user, delta)

    db.add(report.user)
    db.add(report)
    db.commit()
    db.refresh(report)

    if abs(delta) >= 0.05:
        notification = NotificationService(db).create(
            report.user_id,
            "Report confidence updated",
            f"'{report.title}' confidence moved to {int(report.confidence_score * 100)}%.",
            NotificationType.report_status,
        )
        await manager.broadcast(
            "reports_live",
            {"type": "notification.created", "payload": NotificationRead.model_validate(notification).model_dump(mode="json")},
        )
        await manager.broadcast(
            "reports_live",
            {"type": "report.confidence_changed", "payload": ReportRead.model_validate(report).model_dump(mode="json")},
        )
    return _report_detail(repo, report)


@router.post("/reports/{report_id}/comments", response_model=CommentRead, status_code=status.HTTP_201_CREATED)
def add_comment(
    report_id: int,
    payload: CommentCreate,
    db: Session = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> CommentRead:
    if not db.get(Report, report_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")
    comment = Comment(report_id=report_id, user_id=current_user.id, content=payload.content)
    db.add(comment)
    db.commit()
    db.refresh(comment)
    db.refresh(current_user)
    comment.user = current_user
    return CommentRead.model_validate(comment)


@router.get("/reports/{report_id}/comments", response_model=PaginatedResponse[CommentRead])
def list_comments(report_id: int, db: Session = Depends(get_db_session)) -> PaginatedResponse[CommentRead]:
    report = db.get(Report, report_id)
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")
    repo = ReportRepository(db)
    detailed = repo.get(report_id)
    comments = [CommentRead.model_validate(comment) for comment in detailed.comments]
    return PaginatedResponse(items=comments, total=len(comments))


@router.post("/routes/recommend", response_model=RouteRecommendationResponse, tags=["Routing"])
async def recommend_route(payload: RouteRequest, db: Session = Depends(get_db_session)) -> RouteRecommendationResponse:
    repo = ReportRepository(db)
    nearby_reports = repo.nearby_reports(payload.origin.lat, payload.origin.lng, settings.route_corridor_meters)
    enforcement_zones = repo.nearby_enforcement_zones(payload.origin.lat, payload.origin.lng, settings.route_corridor_meters)
    return await routing_service.recommend(
        payload.origin,
        payload.destination,
        payload.preference.value,
        nearby_reports,
        len(enforcement_zones),
    )


@router.get("/notifications", response_model=PaginatedResponse[NotificationRead], tags=["Notifications"])
def list_notifications(
    db: Session = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> PaginatedResponse[NotificationRead]:
    notifications = [NotificationRead.model_validate(item) for item in current_user.notifications]
    notifications.sort(key=lambda item: item.created_at, reverse=True)
    return PaginatedResponse(items=notifications, total=len(notifications))


@router.get("/admin/reports", response_model=PaginatedResponse[ReportRead], tags=["Admin"])
def admin_reports(db: Session = Depends(get_db_session), _: User = Depends(get_current_admin)) -> PaginatedResponse[ReportRead]:
    repo = ReportRepository(db)
    reports = repo.list_reports(include_removed=True)
    items = [ReportRead.model_validate(report) for report in reports]
    return PaginatedResponse(items=items, total=len(items))


@router.patch("/admin/reports/{report_id}/moderate", response_model=ReportRead, tags=["Admin"])
async def moderate_report(
    report_id: int,
    payload: ModerateReportRequest,
    db: Session = Depends(get_db_session),
    admin_user: User = Depends(get_current_admin),
) -> ReportRead:
    report = db.get(Report, report_id)
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")
    report.status = payload.status
    db.add(report)
    db.commit()
    db.refresh(report)
    log_action(db, admin_user.id, "report.moderated", "report", str(report.id), payload.model_dump())
    await manager.broadcast("reports_live", {"type": "report.updated", "payload": ReportRead.model_validate(report).model_dump(mode="json")})
    return ReportRead.model_validate(report)


@router.get("/admin/analytics/overview", response_model=AnalyticsOverview, tags=["Admin"])
def analytics_overview(db: Session = Depends(get_db_session), _: User = Depends(get_current_admin)) -> AnalyticsOverview:
    report_repo = ReportRepository(db)
    user_repo = UserRepository(db)
    overview = report_repo.analytics_overview()
    return AnalyticsOverview(
        **overview,
        total_users=db.query(User).count(),
        top_contributors=[
            {"name": user.full_name, "reputation_score": user.reputation_score, "email": user.email}
            for user in user_repo.list_top_contributors()
        ],
    )


@router.get("/admin/analytics/hotspots", response_model=list[HotspotRead], tags=["Admin"])
def analytics_hotspots(db: Session = Depends(get_db_session), _: User = Depends(get_current_admin)) -> list[HotspotRead]:
    rows = ReportRepository(db).hotspot_rows()
    return [HotspotRead(**row) for row in rows]
