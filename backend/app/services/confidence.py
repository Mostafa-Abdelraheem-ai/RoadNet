from dataclasses import dataclass
from datetime import datetime, timezone

from app.models.enums import ReportCategory, ReportStatus, VoteType


EXPIRATION_HOURS = {
    ReportCategory.accident: 2,
    ReportCategory.police: 2,
    ReportCategory.traffic: 1,
    ReportCategory.enforcement_zone: 8,
    ReportCategory.roadwork: 24,
    ReportCategory.hazard: 8,
    ReportCategory.blocked_road: 6,
    ReportCategory.bad_road: 72,
}


@dataclass
class ConfidenceInputs:
    reporter_reputation: float
    created_at: datetime
    expires_at: datetime
    vote_counts: dict[str, int]
    corroborating_reports: int = 0


class ConfidenceEngine:
    def calculate(self, inputs: ConfidenceInputs) -> tuple[float, ReportStatus]:
        reputation_factor = min(max(inputs.reporter_reputation / 100, 0.1), 1.5)
        confirms = inputs.vote_counts.get(VoteType.confirm.value, 0) + inputs.vote_counts.get(VoteType.upvote.value, 0) * 0.5
        denies = inputs.vote_counts.get(VoteType.deny.value, 0) + inputs.vote_counts.get(VoteType.downvote.value, 0) * 0.5
        vote_score = max(min((confirms - denies) / 10, 0.4), -0.4)

        now = datetime.now(timezone.utc)
        lifetime_seconds = max((inputs.expires_at - inputs.created_at).total_seconds(), 1)
        remaining_ratio = max((inputs.expires_at - now).total_seconds() / lifetime_seconds, 0)
        recency_score = remaining_ratio * 0.25
        corroboration_score = min(inputs.corroborating_reports * 0.05, 0.2)

        score = 0.25 + (reputation_factor * 0.25) + vote_score + recency_score + corroboration_score
        score = max(min(score, 0.99), 0.01)

        if score < 0.2:
            return round(score, 2), ReportStatus.flagged
        if remaining_ratio <= 0:
            return round(score, 2), ReportStatus.expired
        return round(score, 2), ReportStatus.active


def calculate_expiry(category: ReportCategory, now: datetime | None = None):
    base = now or datetime.now(timezone.utc)
    from datetime import timedelta

    return base + timedelta(hours=EXPIRATION_HOURS[category])

