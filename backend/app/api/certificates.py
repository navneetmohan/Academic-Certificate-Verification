import math
import os
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import FileResponse
from sqlalchemy import or_
from sqlalchemy.orm import Session
from app.core.config import settings
from app.database.database import get_db
from app.models.models import Certificate, Institution
from app.schemas.schemas import (
    CertificateCreateRequest,
    CertificateResponse,
    CertificateListItem,
    PaginatedCertificatesResponse,
)
from app.services.auth_service import get_current_institution
from app.services.certificate_service import (
    issue_new_certificate,
    revoke_existing_certificate,
)
from app.blockchain.client import blockchain_service, BlockchainUnavailableError, ContractConfigurationError

router = APIRouter(prefix="/certificates", tags=["Certificates"])


def _to_certificate_response(cert: Certificate) -> CertificateResponse:
    frontend_url = settings.FRONTEND_URL.rstrip("/")
    return CertificateResponse(
        id=cert.id,
        certificate_id=cert.certificate_id,
        student_name=cert.student_name,
        student_id=cert.student_id,
        degree=cert.degree,
        department=cert.department,
        institution_name=cert.institution.name if cert.institution else "Authorized Institution",
        graduation_year=cert.graduation_year,
        certificate_type=cert.certificate_type,
        issue_date=cert.issue_date,
        remarks=cert.remarks,
        certificate_hash=cert.certificate_hash,
        blockchain_tx_hash=cert.blockchain_tx_hash,
        block_number=cert.block_number,
        gas_used=cert.gas_used,
        status=cert.status or ("REVOKED" if cert.revoked else "ISSUED"),
        revoked=cert.revoked,
        revoked_at=cert.revoked_at,
        revocation_tx_hash=cert.revocation_tx_hash,
        issuer_wallet=cert.institution.wallet_address if cert.institution else None,
        created_at=cert.created_at,
        verification_url=f"{frontend_url}/verify/{cert.certificate_id}",
    )


@router.post("", response_model=CertificateResponse, status_code=status.HTTP_201_CREATED)
def issue_certificate(
    data: CertificateCreateRequest,
    institution: Institution = Depends(get_current_institution),
    db: Session = Depends(get_db),
):
    cert = issue_new_certificate(data, institution, db)
    return _to_certificate_response(cert)


@router.get("", response_model=PaginatedCertificatesResponse)
def list_certificates(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    search: Optional[str] = Query(None, max_length=100),
    status_filter: Optional[str] = Query(None, alias="status"),
    degree: Optional[str] = Query(None, max_length=255),
    date_from: Optional[str] = Query(None, max_length=20),
    date_to: Optional[str] = Query(None, max_length=20),
    sort_by: str = Query("created_at"),
    sort_dir: str = Query("desc"),
    institution: Institution = Depends(get_current_institution),
    db: Session = Depends(get_db),
):
    query = db.query(Certificate).filter(Certificate.institution_id == institution.id)

    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Certificate.certificate_id.ilike(term),
                Certificate.student_name.ilike(term),
                Certificate.student_id.ilike(term),
                Certificate.degree.ilike(term),
                Certificate.department.ilike(term),
            )
        )

    if status_filter and status_filter.upper() != "ALL":
        if status_filter.upper() == "REVOKED":
            query = query.filter(Certificate.revoked == True)
        elif status_filter.upper() in ("ISSUED", "ACTIVE", "VALID"):
            query = query.filter(Certificate.revoked == False)

    if degree and degree != "ALL":
        query = query.filter(Certificate.degree == degree)

    if date_from:
        query = query.filter(Certificate.issue_date >= date_from)

    if date_to:
        query = query.filter(Certificate.issue_date <= date_to)

    sort_map = {
        "created_at": Certificate.created_at,
        "issue_date": Certificate.issue_date,
        "student_name": Certificate.student_name,
        "certificate_id": Certificate.certificate_id,
        "graduation_year": Certificate.graduation_year,
    }
    sort_col = sort_map.get(sort_by, Certificate.created_at)
    query = query.order_by(sort_col.asc() if sort_dir.lower() == "asc" else sort_col.desc())

    total = query.count()
    total_pages = max(1, math.ceil(total / page_size))
    items = query.offset((page - 1) * page_size).limit(page_size).all()

    distinct_degrees = [
        d[0]
        for d in db.query(Certificate.degree)
        .filter(Certificate.institution_id == institution.id)
        .distinct()
        .all()
    ]

    return PaginatedCertificatesResponse(
        items=[CertificateListItem.model_validate(c) for c in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
        degrees=sorted(distinct_degrees),
    )


@router.get("/{certificate_id}", response_model=CertificateResponse)
def get_certificate_details(
    certificate_id: str,
    institution: Institution = Depends(get_current_institution),
    db: Session = Depends(get_db),
):
    cert = db.query(Certificate).filter(Certificate.certificate_id == certificate_id).first()
    if not cert:
        raise HTTPException(status_code=404, detail="Certificate not found")
    if cert.institution_id != institution.id:
        raise HTTPException(status_code=403, detail="Not authorized to access this certificate")
    return _to_certificate_response(cert)


@router.get("/{certificate_id}/download")
def download_certificate(
    certificate_id: str,
    institution: Institution = Depends(get_current_institution),
    db: Session = Depends(get_db),
):
    cert = db.query(Certificate).filter(Certificate.certificate_id == certificate_id).first()
    if not cert or not os.path.exists(cert.file_path):
        raise HTTPException(status_code=404, detail="Certificate file not found")
    if cert.institution_id != institution.id:
        raise HTTPException(status_code=403, detail="Not authorized to download this certificate")

    return FileResponse(
        path=cert.file_path,
        media_type="application/pdf",
        filename=f"{cert.certificate_id}.pdf",
    )


@router.post("/{certificate_id}/revoke", response_model=CertificateResponse)
def revoke_certificate(
    certificate_id: str,
    institution: Institution = Depends(get_current_institution),
    db: Session = Depends(get_db),
):
    cert = revoke_existing_certificate(certificate_id, institution, db)
    return _to_certificate_response(cert)


@router.get("/{certificate_id}/status")
def get_onchain_status(certificate_id: str):
    try:
        return blockchain_service.get_certificate_status(certificate_id)
    except (BlockchainUnavailableError, ContractConfigurationError) as e:
        raise HTTPException(status_code=503, detail=str(e))
