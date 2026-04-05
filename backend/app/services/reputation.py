from app.models.user import User


class ReputationService:
    def reward_reporter(self, user: User, confidence_delta: float) -> None:
        user.reputation_score = min(100.0, user.reputation_score + (confidence_delta * 10))

    def penalize_reporter(self, user: User, confidence_delta: float) -> None:
        user.reputation_score = max(0.0, user.reputation_score - abs(confidence_delta * 12))

