import math
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.models.models import BlockchainTransaction, Certificate, Institution
from app.schemas.schemas import (
    TransactionDetailResponse,
    BlockchainStatusResponse,
    PaginatedTransactionsResponse,
    ExplorerTransactionItem,
)
from app.blockchain.client import blockchain_service
from app.services.auth_service import get_current_institution

router = APIRouter(prefix="/blockchain", tags=["Blockchain"])


@router.get("/status", response_model=BlockchainStatusResponse)
def get_blockchain_status():
    return BlockchainStatusResponse(**blockchain_service.get_network_status())


@router.get("/transactions", response_model=PaginatedTransactionsResponse)
def list_blockchain_transactions(
    page: int = Query(1, ge=1),
    page_size: int = Query(15, ge=1, le=100),
    tx_type: Optional[str] = Query(None),
    search: Optional[str] = Query(None, max_length=100),
    institution: Institution = Depends(get_current_institution),
    db: Session = Depends(get_db),
):
    query = (
        db.query(BlockchainTransaction)
        .join(Certificate, BlockchainTransaction.certificate_id == Certificate.certificate_id)
        .filter(Certificate.institution_id == institution.id)
    )

    if tx_type and tx_type.upper() != "ALL":
        query = query.filter(BlockchainTransaction.transaction_type == tx_type.upper())

    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                BlockchainTransaction.certificate_id.ilike(term),
                BlockchainTransaction.transaction_hash.ilike(term),
            )
        )

    query = query.order_by(BlockchainTransaction.timestamp.desc())
    total = query.count()
    total_pages = max(1, math.ceil(total / page_size))
    items = query.offset((page - 1) * page_size).limit(page_size).all()

    return PaginatedTransactionsResponse(
        items=[ExplorerTransactionItem.model_validate(t) for t in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/transaction/{tx_hash}", response_model=TransactionDetailResponse)
def get_transaction(tx_hash: str):
    details = blockchain_service.get_transaction_details(tx_hash)
    if "error" in details:
        raise HTTPException(status_code=404, detail=details["error"])
    return details
