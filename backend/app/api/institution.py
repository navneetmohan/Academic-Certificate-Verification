from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.models.models import Institution, Certificate
from app.schemas.schemas import InstitutionUpdateRequest
from app.services.auth_service import get_current_institution
from app.services.activity_service import log_activity
from app.blockchain.client import blockchain_service

router = APIRouter(prefix="/institution", tags=["Institution Management"])


@router.get("")
def get_institution_profile(
    institution: Institution = Depends(get_current_institution),
    db: Session = Depends(get_db),
):
    onchain_authorized = None
    if blockchain_service.is_connected() and blockchain_service.contract is not None:
        try:
            onchain_authorized = blockchain_service.is_authorized_issuer(institution.wallet_address)
        except Exception:
            onchain_authorized = None

    cert_count = db.query(Certificate).filter(Certificate.institution_id == institution.id).count()
    revoked_count = (
        db.query(Certificate)
        .filter(Certificate.institution_id == institution.id, Certificate.revoked == True)
        .count()
    )

    return {
        "id": institution.id,
        "name": institution.name,
        "email": institution.email,
        "wallet_address": institution.wallet_address,
        "role": institution.role,
        "is_authorized": institution.is_authorized,
        "onchain_authorized": onchain_authorized,
        "created_at": institution.created_at,
        "certificates_issued": cert_count,
        "certificates_revoked": revoked_count,
    }


@router.patch("")
def update_institution_profile(
    payload: InstitutionUpdateRequest,
    institution: Institution = Depends(get_current_institution),
    db: Session = Depends(get_db),
):
    if payload.name:
        institution.name = payload.name.strip()
        db.commit()
        db.refresh(institution)
        log_activity(
            db,
            action="SETTINGS_UPDATED",
            status="SUCCESS",
            institution_id=institution.id,
            actor_email=institution.email,
            details=f"Updated institution name to '{institution.name}'",
        )

    return {
        "id": institution.id,
        "name": institution.name,
        "email": institution.email,
        "wallet_address": institution.wallet_address,
        "role": institution.role,
        "is_authorized": institution.is_authorized,
    }
