from sqlalchemy.orm import Session

from app.models.audit_log import AuditLog


def log_action(db: Session, actor_user_id: int | None, action: str, entity_type: str, entity_id: str, metadata: dict | None = None) -> None:
    db.add(
        AuditLog(
            actor_user_id=actor_user_id,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            metadata_json=metadata,
        )
    )
    db.commit()

