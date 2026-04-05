from __future__ import annotations

import csv
from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy import select

from app.core.config import settings
from app.core.security import get_password_hash
from app.db.session import SessionLocal
from app.models.enforcement_zone import EnforcementZone
from app.models.enums import NotificationType, ReportCategory, SourceType
from app.models.notification import Notification
from app.models.report import Report
from app.models.roads_seed_metadata import RoadsSeedMetadata
from app.models.user import User
from app.services.confidence import calculate_expiry
from app.utils.geo import point_wkt

DEMO_LOCATIONS = [
    ("Nasr City accident on Mostafa El-Nahas", ReportCategory.accident, 30.0517, 31.3401, "Two-lane slow down near Abbas El Akkad."),
    ("Heliopolis traffic building up", ReportCategory.traffic, 30.0913, 31.3205, "Traffic pressure near Salah Salem approach."),
    ("Maadi roadwork", ReportCategory.roadwork, 29.9602, 31.2524, "Maintenance crew reducing road width."),
    ("New Cairo hazard", ReportCategory.hazard, 30.0286, 31.4748, "Loose debris on connector ramp."),
    ("Ring Road blocked shoulder", ReportCategory.blocked_road, 30.0175, 31.2840, "Disabled truck affecting shoulder lane."),
    ("6th October connector rough pavement", ReportCategory.bad_road, 29.9992, 31.0185, "Surface damage and uneven asphalt."),
]


def seed_demo_data() -> None:
    db = SessionLocal()
    try:
        if db.scalar(select(User).limit(1)):
            return

        password = get_password_hash(settings.default_demo_password)
        users = [
            User(full_name="RoadNet Admin", email="admin@roadnet.local", phone="+201000000001", hashed_password=password, is_admin=True, reputation_score=92),
            User(full_name="Mariam Hassan", email="mariam@roadnet.local", phone="+201000000002", hashed_password=password, reputation_score=76),
            User(full_name="Omar Tarek", email="omar@roadnet.local", phone="+201000000003", hashed_password=password, reputation_score=68),
        ]
        db.add_all(users)
        db.flush()

        db.add(
            RoadsSeedMetadata(
                source_name="Cairo MVP Safety Metadata",
                source_type="manual_seed",
                notes="Neighborhood-oriented seed metadata for Cairo-only MVP demo.",
            )
        )

        for index, (title, category, lat, lng, description) in enumerate(DEMO_LOCATIONS):
            report = Report(
                user_id=users[index % len(users)].id,
                category=category,
                title=title,
                description=description,
                latitude=lat,
                longitude=lng,
                geom=point_wkt(lng, lat),
                severity=3 if category in {ReportCategory.accident, ReportCategory.blocked_road} else 2,
                source_type=SourceType.seeded,
                expires_at=calculate_expiry(category),
                confidence_score=0.72,
            )
            db.add(report)

        csv_path = Path(__file__).with_name("sample_enforcement_zones.csv")
        with csv_path.open("r", encoding="utf-8") as file_obj:
            reader = csv.DictReader(file_obj)
            for row in reader:
                db.add(
                    EnforcementZone(
                        label=row["label"],
                        center_latitude=float(row["latitude"]),
                        center_longitude=float(row["longitude"]),
                        geom=point_wkt(float(row["longitude"]), float(row["latitude"])),
                        radius_meters=int(row["radius_meters"]),
                        confidence_score=float(row["confidence_score"]),
                        source=row["source"],
                        last_verified_at=datetime.fromisoformat(row["last_verified_at"]),
                    )
                )

        db.flush()
        for user in users:
            db.add(
                Notification(
                    user_id=user.id,
                    title="Welcome to RoadNet Cairo",
                    body="The live Cairo safety map is ready with seeded demo events.",
                    type=NotificationType.admin_message,
                )
            )

        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    seed_demo_data()

