from sqlalchemy.orm import Session

from app.models.enums import NotificationType
from app.models.notification import Notification


class NotificationService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def create(self, user_id: int, title: str, body: str, notification_type: NotificationType) -> Notification:
        notification = Notification(user_id=user_id, title=title, body=body, type=notification_type)
        self.db.add(notification)
        self.db.commit()
        self.db.refresh(notification)
        return notification

