from collections import Counter, defaultdict
from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.models.models import Certificate, BlockchainTransaction, ActivityLog, Institution
from app.schemas.schemas import (
    DashboardStatsResponse,
    MonthlyTrendPoint,
    CategoryCount,
    ActivityLogItem,
)
from app.blockchain.client import blockchain_service
from app.services.auth_service import get_current_institution

router = APIRouter(prefix="/stats", tags=["Statistics"])


@router.get("", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    institution: Institution = Depends(get_current_institution),
    db: Session = Depends(get_db),
):
    certs = db.query(Certificate).filter(Certificate.institution_id == institution.id).all()
    total = len(certs)
    revoked = sum(1 for c in certs if c.revoked)
    valid = total - revoked

    now = datetime.now(timezone.utc)
    current_ym = now.strftime("%Y-%m")
    issued_this_month = sum(
        1
        for c in certs
        if (c.issue_date and c.issue_date.startswith(current_ym))
        or (c.created_at and c.created_at.strftime("%Y-%m") == current_ym)
    )

    total_transactions = (
        db.query(BlockchainTransaction)
        .join(Certificate, BlockchainTransaction.certificate_id == Certificate.certificate_id)
        .filter(Certificate.institution_id == institution.id)
        .count()
    )

    # Monthly trends (last 6 months)
    month_keys = []
    y, m = now.year, now.month
    for _ in range(6):
        month_keys.append(f"{y:04d}-{m:02d}")
        m -= 1
        if m == 0:
            m = 12
            y -= 1
    month_keys.reverse()

    issued_by_month: dict[str, int] = defaultdict(int)
    revoked_by_month: dict[str, int] = defaultdict(int)
    for c in certs:
        ym = (
            c.issue_date[:7]
            if c.issue_date and len(c.issue_date) >= 7
            else c.created_at.strftime("%Y-%m")
        )
        issued_by_month[ym] += 1
        if c.revoked:
            rym = c.revoked_at.strftime("%Y-%m") if c.revoked_at else ym
            revoked_by_month[rym] += 1

    monthly_trends = [
        MonthlyTrendPoint(
            month=mk,
            issued=issued_by_month.get(mk, 0),
            revoked=revoked_by_month.get(mk, 0),
        )
        for mk in month_keys
    ]

    degree_counts = Counter(c.degree for c in certs)
    degree_distribution = [
        CategoryCount(name=deg, count=cnt)
        for deg, cnt in degree_counts.most_common(6)
    ]

    status_distribution = [
        CategoryCount(name="Active", count=valid),
        CategoryCount(name="Revoked", count=revoked),
    ]

    recent_logs = (
        db.query(ActivityLog)
        .filter(ActivityLog.institution_id == institution.id)
        .order_by(ActivityLog.created_at.desc())
        .limit(8)
        .all()
    )

    net = blockchain_service.get_network_status()

    return DashboardStatsResponse(
        total_certificates=total,
        valid_certificates=valid,
        revoked_certificates=revoked,
        issued_this_month=issued_this_month,
        total_transactions=total_transactions,
        institution_authorized=institution.is_authorized,
        institution_name=institution.name,
        blockchain_connected=net["connected"],
        network_name=net["network_name"],
        chain_id=net["chain_id"],
        latest_block=net["latest_block"],
        contract_address=net["contract_address"],
        institution_wallet=institution.wallet_address,
        monthly_trends=monthly_trends,
        degree_distribution=degree_distribution,
        status_distribution=status_distribution,
        recent_activity=[ActivityLogItem.model_validate(a) for a in recent_logs],
    )
