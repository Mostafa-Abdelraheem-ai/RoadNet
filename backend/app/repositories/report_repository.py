from datetime import datetime, timezone

from geoalchemy2.functions import ST_DWithin, ST_MakePoint, ST_SetSRID
from sqlalchemy import case, func, select
from sqlalchemy.orm import Session, joinedload

from app.models.comment import Comment
from app.models.enforcement_zone import EnforcementZone
from app.models.enums import ReportStatus, VoteType
from app.models.report import Report
from app.models.report_vote import ReportVote


class ReportRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def create(self, report: Report) -> Report:
        self.db.add(report)
        self.db.commit()
        self.db.refresh(report)
        return report

    def get(self, report_id: int) -> Report | None:
        stmt = (
            select(Report)
            .options(joinedload(Report.user), joinedload(Report.comments).joinedload(Comment.user), joinedload(Report.votes))
            .where(Report.id == report_id)
        )
        return self.db.scalar(stmt)

    def list_reports(self, include_removed: bool = False) -> list[Report]:
        stmt = select(Report).options(joinedload(Report.user)).order_by(Report.created_at.desc())
        if not include_removed:
            stmt = stmt.where(Report.status != ReportStatus.removed)
        return list(self.db.scalars(stmt).unique())

    def nearby_reports(self, lat: float, lng: float, radius: int) -> list[Report]:
        point = ST_SetSRID(ST_MakePoint(lng, lat), 4326)
        stmt = (
            select(Report)
            .options(joinedload(Report.user))
            .where(Report.status == ReportStatus.active)
            .where(Report.expires_at > datetime.now(timezone.utc))
            .where(ST_DWithin(Report.geom, point, radius))
            .order_by(Report.created_at.desc())
        )
        return list(self.db.scalars(stmt).unique())

    def nearby_enforcement_zones(self, lat: float, lng: float, radius: int) -> list[EnforcementZone]:
        point = ST_SetSRID(ST_MakePoint(lng, lat), 4326)
        stmt = select(EnforcementZone).where(ST_DWithin(EnforcementZone.geom, point, radius))
        return list(self.db.scalars(stmt))

    def get_vote(self, report_id: int, user_id: int) -> ReportVote | None:
        stmt = select(ReportVote).where(ReportVote.report_id == report_id, ReportVote.user_id == user_id)
        return self.db.scalar(stmt)

    def save_vote(self, vote: ReportVote) -> ReportVote:
        self.db.add(vote)
        self.db.commit()
        self.db.refresh(vote)
        return vote

    def add_comment(self, comment: Comment) -> Comment:
        self.db.add(comment)
        self.db.commit()
        self.db.refresh(comment)
        return comment

    def analytics_overview(self) -> dict:
        total_reports = self.db.scalar(select(func.count(Report.id))) or 0
        active_reports = self.db.scalar(select(func.count(Report.id)).where(Report.status == ReportStatus.active)) or 0
        flagged_reports = self.db.scalar(select(func.count(Report.id)).where(Report.status == ReportStatus.flagged)) or 0
        average_confidence = self.db.scalar(select(func.coalesce(func.avg(Report.confidence_score), 0.0))) or 0.0
        category_rows = self.db.execute(select(Report.category, func.count(Report.id)).group_by(Report.category)).all()
        return {
            "total_reports": total_reports,
            "active_reports": active_reports,
            "flagged_reports": flagged_reports,
            "average_confidence": round(float(average_confidence), 2),
            "category_distribution": {str(category.value): count for category, count in category_rows},
        }

    def hotspot_rows(self, limit: int = 10) -> list[dict]:
        stmt = (
            select(
                Report.latitude.label("latitude"),
                Report.longitude.label("longitude"),
                func.count(Report.id).label("incident_count"),
                func.max(
                    case(
                        (Report.category.is_not(None), Report.category),
                        else_=None,
                    )
                ).label("dominant_category"),
            )
            .where(Report.status == ReportStatus.active)
            .group_by(Report.latitude, Report.longitude)
            .order_by(func.count(Report.id).desc())
            .limit(limit)
        )
        return [dict(row._mapping) for row in self.db.execute(stmt)]

    def vote_breakdown(self, report: Report) -> dict[str, int]:
        counts = {vote_type.value: 0 for vote_type in VoteType}
        for vote in report.votes:
            counts[vote.vote_type.value] += 1
        return counts

