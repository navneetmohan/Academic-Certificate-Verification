import os
import re
from datetime import datetime, timezone
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from app.core.config import settings
from app.models.models import Certificate, Institution, BlockchainTransaction
from app.schemas.schemas import CertificateCreateRequest
from app.utils.pdf_generator import generate_certificate_pdf
from app.utils.hashing import compute_sha256
from app.blockchain.client import (
    blockchain_service,
    BlockchainUnavailableError,
    ContractConfigurationError,
    ContractTransactionError,
)
from app.services.activity_service import log_activity

CERTIFICATES_DIR = settings.CERTIFICATE_STORAGE_PATH
os.makedirs(CERTIFICATES_DIR, exist_ok=True)


def generate_unique_certificate_id(db: Session) -> str:
    """Generates sequential academic certificate ID format: CERT-YYYY-XXXX safely."""
    year = datetime.now(timezone.utc).year
    prefix = f"CERT-{year}-"
    existing_ids = (
        db.query(Certificate.certificate_id)
        .filter(Certificate.certificate_id.like(f"{prefix}%"))
        .all()
    )
    max_seq = 0
    for (cid,) in existing_ids:
        match = re.match(rf"^CERT-{year}-(\d+)$", cid)
        if match:
            max_seq = max(max_seq, int(match.group(1)))

    next_seq = max_seq + 1
    candidate_id = f"{prefix}{next_seq:04d}"
    while db.query(Certificate).filter(Certificate.certificate_id == candidate_id).first():
        next_seq += 1
        candidate_id = f"{prefix}{next_seq:04d}"
    return candidate_id


def issue_new_certificate(
    data: CertificateCreateRequest,
    institution: Institution,
    db: Session,
) -> Certificate:
    if not institution.is_authorized:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Institution account is not authorized to issue certificates.",
        )

    # Duplicate certificate detection for active credentials
    duplicate = (
        db.query(Certificate)
        .filter(
            Certificate.institution_id == institution.id,
            Certificate.student_id == data.student_id.strip(),
            Certificate.degree == data.degree.strip(),
            Certificate.graduation_year == data.graduation_year,
            Certificate.revoked == False,
        )
        .first()
    )
    if duplicate:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"An active certificate ({duplicate.certificate_id}) already exists for "
                f"Student ID '{data.student_id}' in '{data.degree}' ({data.graduation_year})."
            ),
        )

    certificate_id = generate_unique_certificate_id(db)
    issue_date = data.issue_date or datetime.now(timezone.utc).strftime("%Y-%m-%d")
    institution_name = (data.institution_name or institution.name).strip()

    # 1. Generate canonical PDF Certificate with configurable public verification URL
    verification_base_url = f"{settings.FRONTEND_URL.rstrip('/')}/verify"

    pdf_bytes = generate_certificate_pdf(
        certificate_id=certificate_id,
        student_name=data.student_name.strip(),
        student_id=data.student_id.strip(),
        degree=data.degree.strip(),
        department=data.department.strip(),
        institution_name=institution_name,
        graduation_year=data.graduation_year,
        issue_date=issue_date,
        certificate_type=data.certificate_type.strip(),
        verification_base_url=verification_base_url,
    )

    # 2. Compute SHA-256 Hash of the PDF
    cert_hash = compute_sha256(pdf_bytes)

    # 3. Store PDF to local filesystem
    os.makedirs(CERTIFICATES_DIR, exist_ok=True)
    file_name = f"{certificate_id}.pdf"
    file_path = os.path.join(CERTIFICATES_DIR, file_name)
    with open(file_path, "wb") as f:
        f.write(pdf_bytes)

    # 4. Record Certificate Hash on Blockchain before persisting DB record
    try:
        tx_result = blockchain_service.issue_certificate(
            certificate_id=certificate_id,
            certificate_hash=cert_hash,
        )
    except (BlockchainUnavailableError, ContractConfigurationError) as e:
        if os.path.exists(file_path):
            os.remove(file_path)
        log_activity(
            db,
            action="TX_FAILED",
            status="ERROR",
            institution_id=institution.id,
            actor_email=institution.email,
            resource_id=certificate_id,
            details=str(e),
        )
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Blockchain network unavailable: {str(e)}",
        )
    except ContractTransactionError as e:
        if os.path.exists(file_path):
            os.remove(file_path)
        log_activity(
            db,
            action="TX_FAILED",
            status="ERROR",
            institution_id=institution.id,
            actor_email=institution.email,
            resource_id=certificate_id,
            details=str(e),
        )
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Smart contract rejected issuance: {str(e)}",
        )
    except Exception as e:
        if os.path.exists(file_path):
            os.remove(file_path)
        log_activity(
            db,
            action="TX_FAILED",
            status="ERROR",
            institution_id=institution.id,
            actor_email=institution.email,
            resource_id=certificate_id,
            details=str(e),
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Blockchain transaction failed: {str(e)}",
        )

    tx_hash = tx_result["tx_hash"]
    block_number = tx_result["block_number"]
    gas_used = tx_result.get("gas_used")

    # 5. Persist Off-Chain Record in Database
    cert = Certificate(
        certificate_id=certificate_id,
        student_name=data.student_name.strip(),
        student_id=data.student_id.strip(),
        degree=data.degree.strip(),
        department=data.department.strip(),
        institution_id=institution.id,
        graduation_year=data.graduation_year,
        certificate_type=data.certificate_type.strip(),
        issue_date=issue_date,
        remarks=data.remarks.strip() if data.remarks else None,
        file_path=file_path,
        certificate_hash=cert_hash,
        blockchain_tx_hash=tx_hash,
        block_number=block_number,
        gas_used=gas_used,
        status="ISSUED",
        revoked=False,
    )
    db.add(cert)
    db.flush()

    tx_record = BlockchainTransaction(
        certificate_id=certificate_id,
        transaction_hash=tx_hash,
        transaction_type="ISSUE",
        block_number=block_number,
        from_address=tx_result.get("issuer"),
        to_address=tx_result.get("to_address"),
        gas_used=gas_used,
        status="CONFIRMED",
    )
    db.add(tx_record)

    log_activity(
        db,
        action="CERT_ISSUED",
        status="SUCCESS",
        institution_id=institution.id,
        actor_email=institution.email,
        resource_id=certificate_id,
        details=f"Issued {data.degree} to {data.student_name} (Block #{block_number})",
        commit=False,
    )

    db.commit()
    db.refresh(cert)
    return cert


def revoke_existing_certificate(
    certificate_id: str,
    institution: Institution,
    db: Session,
) -> Certificate:
    cert = db.query(Certificate).filter(Certificate.certificate_id == certificate_id).first()
    if not cert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Certificate {certificate_id} not found.",
        )

    if cert.institution_id != institution.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the issuing institution can revoke this certificate.",
        )

    if cert.revoked:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Certificate {certificate_id} is already revoked.",
        )

    try:
        tx_result = blockchain_service.revoke_certificate(certificate_id)
    except (BlockchainUnavailableError, ContractConfigurationError) as e:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Blockchain network unavailable: {str(e)}",
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Blockchain revocation failed: {str(e)}",
        )

    tx_hash = tx_result["tx_hash"]
    block_number = tx_result["block_number"]
    gas_used = tx_result.get("gas_used")

    cert.revoked = True
    cert.status = "REVOKED"
    cert.revoked_at = datetime.now(timezone.utc)
    cert.revocation_tx_hash = tx_hash

    tx_record = BlockchainTransaction(
        certificate_id=certificate_id,
        transaction_hash=tx_hash,
        transaction_type="REVOKE",
        block_number=block_number,
        from_address=tx_result.get("issuer"),
        to_address=tx_result.get("to_address"),
        gas_used=gas_used,
        status="CONFIRMED",
    )
    db.add(tx_record)

    log_activity(
        db,
        action="CERT_REVOKED",
        status="WARNING",
        institution_id=institution.id,
        actor_email=institution.email,
        resource_id=certificate_id,
        details=f"Revoked certificate {certificate_id} on-chain (Block #{block_number})",
        commit=False,
    )

    db.commit()
    db.refresh(cert)
    return cert
