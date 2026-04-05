from datetime import datetime, timezone

from sqlalchemy import select

from app.db.session import SessionLocal
from app.models.enums import ReportStatus
from app.models.report import Report
from app.workers.celery_app import celery_app


@celery_app.task
def expire_reports_task() -> int:
    db = SessionLocal()
    try:
        reports = list(
            db.scalars(
                select(Report).where(Report.status == ReportStatus.active, Report.expires_at <= datetime.now(timezone.utc))
            )
        )
        for report in reports:
            report.status = ReportStatus.expired
        db.commit()
        return len(reports)
    finally:
        db.close()

