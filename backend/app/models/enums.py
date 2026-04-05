from enum import Enum


class ReportCategory(str, Enum):
    accident = "accident"
    police = "police"
    enforcement_zone = "enforcement_zone"
    roadwork = "roadwork"
    traffic = "traffic"
    hazard = "hazard"
    blocked_road = "blocked_road"
    bad_road = "bad_road"


class ReportStatus(str, Enum):
    active = "active"
    expired = "expired"
    flagged = "flagged"
    removed = "removed"


class VoteType(str, Enum):
    confirm = "confirm"
    deny = "deny"
    upvote = "upvote"
    downvote = "downvote"


class SourceType(str, Enum):
    user = "user"
    seeded = "seeded"
    inferred = "inferred"
    admin = "admin"


class NotificationType(str, Enum):
    nearby_report = "nearby_report"
    report_status = "report_status"
    admin_message = "admin_message"


class RoutePreference(str, Enum):
    fastest = "fastest"
    safest = "safest"
    balanced = "balanced"

