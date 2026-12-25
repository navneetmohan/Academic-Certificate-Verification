from typing import Optional
from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException, Request, status
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.rate_limit import rate_limiter, get_client_ip
from app.database.database import get_db
from app.schemas.schemas import VerifyResponse
from app.services.verification_service import verify_certificate_record
from app.models.models import Certificate

router = APIRouter(prefix="/verify", tags=["Verification"])

ALLOWED_PDF_MIMES = {"application/pdf", "application/x-pdf", "application/octet-stream"}


@router.get("/{certificate_id}", response_model=VerifyResponse)
def verify_by_id(
    certificate_id: str,
    request: Request,
    db: Session = Depends(get_db),
):
    """Public verification endpoint to verify certificate authenticity on the blockchain by ID."""
    rate_limiter.check(f"verify:{get_client_ip(request)}", limit=settings.RATE_LIMIT_VERIFY_PER_MINUTE)
    return verify_certificate_record(
        certificate_id=certificate_id.strip(),
        pdf_bytes=None,
        db=db,
    )


@router.post("", response_model=VerifyResponse)
async def verify_uploaded_file(
    request: Request,
    file: UploadFile = File(...),
    certificate_id: Optional[str] = Form(None),
    db: Session = Depends(get_db),
):
    """
    Public verification endpoint accepting an uploaded PDF certificate.
    Computes SHA-256 fingerprint of raw PDF bytes and compares against the blockchain ledger.
    """
    rate_limiter.check(f"verify:{get_client_ip(request)}", limit=settings.RATE_LIMIT_VERIFY_PER_MINUTE)

    if file.content_type and file.content_type.lower() not in ALLOWED_PDF_MIMES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Unsupported file type. Only PDF documents are accepted.",
        )

    # Read bounded size (+1 byte to detect oversized uploads without loading huge files)
    max_bytes = settings.max_upload_size_bytes
    pdf_bytes = await file.read(max_bytes + 1)
    if not pdf_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(pdf_bytes) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB} MB.",
        )
    if not pdf_bytes.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid PDF file: missing %PDF- header signature.",
        )

    return verify_certificate_record(
        certificate_id=certificate_id.strip() if certificate_id else None,
        pdf_bytes=pdf_bytes,
        db=db,
    )


@router.post("/tamper-test/{certificate_id}", response_model=VerifyResponse)
def test_tampered_document(
    certificate_id: str,
    request: Request,
    db: Session = Depends(get_db),
):
    """
    Demonstration helper: simulates a tampered certificate by altering bytes
    of an issued certificate in memory to prove cryptographic tampering detection.
    """
    rate_limiter.check(f"verify:{get_client_ip(request)}", limit=settings.RATE_LIMIT_VERIFY_PER_MINUTE)

    cert = db.query(Certificate).filter(Certificate.certificate_id == certificate_id).first()
    if not cert:
        raise HTTPException(status_code=404, detail="Certificate not found")

    with open(cert.file_path, "rb") as f:
        original_bytes = bytearray(f.read())

    if len(original_bytes) > 200:
        for idx in range(100, 110):
            original_bytes[idx] = (original_bytes[idx] + 1) % 256

    return verify_certificate_record(
        certificate_id=certificate_id,
        pdf_bytes=bytes(original_bytes),
        db=db,
    )
