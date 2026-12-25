from datetime import datetime, timezone
from typing import Optional
from sqlalchemy.orm import Session
from app.models.models import Certificate
from app.schemas.schemas import VerifyResponse
from app.utils.hashing import compute_sha256, verify_hash_match
from app.blockchain.client import (
    blockchain_service,
    BlockchainUnavailableError,
    ContractConfigurationError,
)
from app.services.activity_service import log_activity


def verify_certificate_record(
    certificate_id: Optional[str],
    pdf_bytes: Optional[bytes],
    db: Session,
) -> VerifyResponse:
    now_iso = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    calculated_hash = compute_sha256(pdf_bytes) if pdf_bytes is not None else None

    # If certificate_id was not provided, resolve via calculated SHA-256 fingerprint
    if not certificate_id and calculated_hash:
        match = db.query(Certificate).filter(Certificate.certificate_hash == calculated_hash).first()
        if match:
            certificate_id = match.certificate_id

    if not certificate_id:
        return VerifyResponse(
            status="NOT_FOUND",
            is_authentic=False,
            certificate_id=None,
            hash_matches=False,
            is_revoked=False,
            blockchain_available=blockchain_service.is_connected(),
            verified_at=now_iso,
            calculated_hash=calculated_hash,
            message="Certificate ID was not provided and no matching document fingerprint was found in the registry.",
        )

    # 1. Authoritative check on Blockchain (never treat blockchain unavailability as invalid or valid)
    try:
        onchain_status = blockchain_service.get_certificate_status(certificate_id)
    except (BlockchainUnavailableError, ContractConfigurationError) as e:
        return VerifyResponse(
            status="BLOCKCHAIN_UNAVAILABLE",
            is_authentic=False,
            certificate_id=certificate_id,
            hash_matches=False,
            is_revoked=False,
            blockchain_available=False,
            verified_at=now_iso,
            calculated_hash=calculated_hash,
            message=f"Blockchain verification node is currently unavailable: {str(e)}",
        )
    except Exception as e:
        return VerifyResponse(
            status="ERROR",
            is_authentic=False,
            certificate_id=certificate_id,
            hash_matches=False,
            is_revoked=False,
            blockchain_available=False,
            verified_at=now_iso,
            calculated_hash=calculated_hash,
            message=f"Verification error while querying smart contract: {str(e)}",
        )

    if not onchain_status["exists"]:
        return VerifyResponse(
            status="NOT_FOUND",
            is_authentic=False,
            certificate_id=certificate_id,
            hash_matches=False,
            is_revoked=False,
            blockchain_available=True,
            verified_at=now_iso,
            calculated_hash=calculated_hash,
            message="No blockchain record exists for this certificate ID.",
        )

    onchain_hash = onchain_status["certificate_hash"]
    is_revoked = onchain_status["revoked"]
    issuer_addr = onchain_status["issuer"]
    issued_at = onchain_status["issued_at"]
    issued_at_iso = (
        datetime.fromtimestamp(issued_at, tz=timezone.utc).isoformat().replace("+00:00", "Z")
        if issued_at > 0
        else None
    )

    issuer_authorized: Optional[bool] = None
    if issuer_addr:
        try:
            issuer_authorized = blockchain_service.is_authorized_issuer(issuer_addr)
        except Exception:
            issuer_authorized = None

    # Fetch off-chain metadata for public verification display
    inst_name = None
    student_name = None
    degree = None
    graduation_year = None
    issue_date = None
    tx_hash = None
    block_number = None
    revoked_at_iso = None
    inst_id = None

    db_cert = db.query(Certificate).filter(Certificate.certificate_id == certificate_id).first()
    if db_cert:
        student_name = db_cert.student_name
        degree = db_cert.degree
        graduation_year = db_cert.graduation_year
        issue_date = db_cert.issue_date
        tx_hash = db_cert.blockchain_tx_hash
        block_number = db_cert.block_number
        inst_id = db_cert.institution_id
        if db_cert.revoked_at:
            revoked_at_iso = db_cert.revoked_at.isoformat() + "Z"
        if db_cert.institution:
            inst_name = db_cert.institution.name

    # 2. Hash Verification if PDF was uploaded
    if calculated_hash is not None:
        hash_matches = verify_hash_match(calculated_hash, onchain_hash)
        if not hash_matches:
            try:
                log_activity(
                    db,
                    action="CERT_VERIFIED",
                    status="ERROR",
                    institution_id=inst_id,
                    resource_id=certificate_id,
                    details="PDF verification failed: SHA-256 hash mismatch (possible tampering)",
                )
            except Exception:
                pass
            return VerifyResponse(
                status="INVALID",
                is_authentic=False,
                certificate_id=certificate_id,
                hash_matches=False,
                is_revoked=is_revoked,
                issuer_authorized=issuer_authorized,
                blockchain_available=True,
                issuer_address=issuer_addr,
                institution_name=inst_name,
                student_name=student_name,
                degree=degree,
                graduation_year=graduation_year,
                issue_date=issue_date,
                issued_at=issued_at,
                issued_at_iso=issued_at_iso,
                revoked_at_iso=revoked_at_iso,
                verified_at=now_iso,
                onchain_hash=onchain_hash,
                calculated_hash=calculated_hash,
                block_number=block_number,
                tx_hash=tx_hash,
                message="The uploaded certificate does not match the cryptographic fingerprint recorded on the blockchain.",
            )

    # 3. Revocation check
    if is_revoked:
        try:
            log_activity(
                db,
                action="CERT_VERIFIED",
                status="WARNING",
                institution_id=inst_id,
                resource_id=certificate_id,
                details="Verification returned REVOKED status",
            )
        except Exception:
            pass
        return VerifyResponse(
            status="REVOKED",
            is_authentic=False,
            certificate_id=certificate_id,
            hash_matches=(calculated_hash is None or verify_hash_match(calculated_hash, onchain_hash)),
            is_revoked=True,
            issuer_authorized=issuer_authorized,
            blockchain_available=True,
            issuer_address=issuer_addr,
            institution_name=inst_name,
            student_name=student_name,
            degree=degree,
            graduation_year=graduation_year,
            issue_date=issue_date,
            issued_at=issued_at,
            issued_at_iso=issued_at_iso,
            revoked_at_iso=revoked_at_iso,
            verified_at=now_iso,
            onchain_hash=onchain_hash,
            calculated_hash=calculated_hash,
            block_number=block_number,
            tx_hash=tx_hash,
            message="This certificate was previously issued but has been revoked by the issuing institution.",
        )

    # 4. Authentic / Valid
    try:
        log_activity(
            db,
            action="CERT_VERIFIED",
            status="SUCCESS",
            institution_id=inst_id,
            resource_id=certificate_id,
            details=f"Certificate verified successfully ({'PDF upload' if pdf_bytes else 'ID lookup'})",
        )
    except Exception:
        pass

    return VerifyResponse(
        status="VALID",
        is_authentic=True,
        certificate_id=certificate_id,
        hash_matches=True,
        is_revoked=False,
        issuer_authorized=issuer_authorized,
        blockchain_available=True,
        issuer_address=issuer_addr,
        institution_name=inst_name,
        student_name=student_name,
        degree=degree,
        graduation_year=graduation_year,
        issue_date=issue_date,
        issued_at=issued_at,
        issued_at_iso=issued_at_iso,
        verified_at=now_iso,
        onchain_hash=onchain_hash,
        calculated_hash=calculated_hash or onchain_hash,
        block_number=block_number,
        tx_hash=tx_hash,
        message="Authenticity verified. Certificate cryptographic fingerprint matches the immutable blockchain ledger.",
    )
