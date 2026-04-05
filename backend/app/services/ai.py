from dataclasses import dataclass


@dataclass
class ClassificationResult:
    category_hint: str | None = None
    spam_probability: float = 0.0


class ClassifierService:
    def classify_report_text(self, title: str, description: str | None) -> ClassificationResult:
        text = f"{title} {description or ''}".lower()
        spam_probability = 0.8 if "buy now" in text else 0.05
        return ClassificationResult(category_hint=None, spam_probability=spam_probability)


class ModerationAssistant:
    def review_report(self, title: str, description: str | None) -> dict:
        text = f"{title} {description or ''}".lower()
        flagged_terms = ["weapon", "attack"]
        if any(term in text for term in flagged_terms):
            return {"flagged": True, "reason": "Potentially unsafe content"}
        return {"flagged": False, "reason": None}

