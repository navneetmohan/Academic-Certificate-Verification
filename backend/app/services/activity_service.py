from typing import Optional
from sqlalchemy.orm import Session
from app.models.models import ActivityLog


def log_activity(
    db: Session,
    action: str,
    status: str = "SUCCESS",
    institution_id: Optional[int] = None,
    actor_email: Optional[str] = None,
    resource_id: Optional[str] = None,
    details: Optional[str] = None,
    commit: bool = True,
) -> ActivityLog:
    """Records an audit trail event in the activity_logs table."""
    entry = ActivityLog(
        institution_id=institution_id,
        actor_email=actor_email,
        action=action,
        resource_id=resource_id,
        status=status,
        details=details,
    )
    db.add(entry)
    if commit:
        db.commit()
        db.refresh(entry)
    return entry
