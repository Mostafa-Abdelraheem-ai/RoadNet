from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import ReportCategory, ReportStatus, SourceType, VoteType
from app.schemas.auth import UserRead
from app.schemas.comment import CommentRead


class ReportCreate(BaseModel):
    category: ReportCategory
    title: str
    description: str | None = None
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    severity: int = Field(default=2, ge=1, le=5)


class ReportUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    severity: int | None = Field(default=None, ge=1, le=5)
    status: ReportStatus | None = None


class VoteCreate(BaseModel):
    vote_type: VoteType


class ReportRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    category: ReportCategory
    title: str
    description: str | None
    latitude: float
    longitude: float
    status: ReportStatus
    confidence_score: float
    severity: int
    source_type: SourceType
    expires_at: datetime
    created_at: datetime
    updated_at: datetime
    user: UserRead


class ReportDetail(ReportRead):
    comments: list[CommentRead] = []
    confirm_count: int = 0
    deny_count: int = 0
    upvote_count: int = 0
    downvote_count: int = 0


class NearbySearchParams(BaseModel):
    lat: float = Field(ge=-90, le=90)
    lng: float = Field(ge=-180, le=180)
    radius: int = Field(default=3000, ge=100, le=25000)


class EnforcementZoneRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    label: str
    center_latitude: float
    center_longitude: float
    radius_meters: int
    confidence_score: float
    source: str
    last_verified_at: datetime | None

