import math
from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.models.models import ActivityLog, Institution
from app.schemas.schemas import ActivityLogItem, PaginatedActivityResponse
from app.services.auth_service import get_current_institution

router = APIRouter(prefix="/activity", tags=["Activity Logs"])


@router.get("", response_model=PaginatedActivityResponse)
def list_activity_logs(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    action: Optional[str] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    institution: Institution = Depends(get_current_institution),
    db: Session = Depends(get_db),
):
    query = db.query(ActivityLog).filter(ActivityLog.institution_id == institution.id)

    if action and action != "ALL":
        query = query.filter(ActivityLog.action == action)

    if status_filter and status_filter != "ALL":
        query = query.filter(ActivityLog.status == status_filter.upper())

    query = query.order_by(ActivityLog.created_at.desc())
    total = query.count()
    total_pages = max(1, math.ceil(total / page_size))
    items = query.offset((page - 1) * page_size).limit(page_size).all()

    return PaginatedActivityResponse(
        items=[ActivityLogItem.model_validate(a) for a in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )
