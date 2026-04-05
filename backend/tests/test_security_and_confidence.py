from datetime import datetime, timedelta, timezone

from app.core.security import create_access_token, decode_token, get_password_hash, verify_password
from app.models.enums import ReportCategory, ReportStatus, VoteType
from app.services.confidence import ConfidenceEngine, ConfidenceInputs, calculate_expiry


def test_password_hash_roundtrip() -> None:
    password = "RoadNet123!"
    hashed = get_password_hash(password)
    assert verify_password(password, hashed)


def test_access_token_contains_subject() -> None:
    token = create_access_token("7")
    payload = decode_token(token)
    assert payload["sub"] == "7"
    assert payload["type"] == "access"


def test_confidence_engine_flags_low_confidence() -> None:
    now = datetime.now(timezone.utc)
    engine = ConfidenceEngine()
    score, status = engine.calculate(
        ConfidenceInputs(
            reporter_reputation=10,
            created_at=now - timedelta(hours=1),
            expires_at=now + timedelta(minutes=10),
            vote_counts={
                VoteType.confirm.value: 0,
                VoteType.deny.value: 5,
                VoteType.upvote.value: 0,
                VoteType.downvote.value: 4,
            },
            corroborating_reports=0,
        )
    )
    assert score < 0.2
    assert status == ReportStatus.flagged


def test_expiry_by_category() -> None:
    now = datetime.now(timezone.utc)
    accident_expiry = calculate_expiry(ReportCategory.accident, now=now)
    bad_road_expiry = calculate_expiry(ReportCategory.bad_road, now=now)
    assert accident_expiry < bad_road_expiry

