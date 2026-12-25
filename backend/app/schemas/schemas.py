from typing import Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel, EmailStr, Field, ConfigDict


# Auth schemas
class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=256)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=256)
    new_password: str = Field(..., min_length=8, max_length=256)


class InstitutionUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=255)


class InstitutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    wallet_address: str
    email: str
    role: str = "admin"
    is_authorized: bool
    created_at: Optional[datetime] = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    institution: InstitutionResponse


# Certificate schemas
class CertificateCreateRequest(BaseModel):
    student_name: str = Field(..., min_length=2, max_length=255)
    student_id: str = Field(..., min_length=2, max_length=100)
    degree: str = Field(..., min_length=2, max_length=255)
    department: str = Field(..., min_length=2, max_length=255)
    institution_name: Optional[str] = Field(None, max_length=255)
    graduation_year: int = Field(..., ge=1950, le=2100)
    certificate_type: str = Field(default="Bachelor of Science", max_length=100)
    issue_date: Optional[str] = Field(None, max_length=50)
    remarks: Optional[str] = Field(None, max_length=1000)


class CertificateListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    certificate_id: str
    student_name: str
    student_id: str
    degree: str
    department: str
    graduation_year: int
    certificate_type: str
    issue_date: str
    status: str = "ISSUED"
    revoked: bool
    blockchain_tx_hash: str
    block_number: Optional[int] = None
    created_at: datetime


class PaginatedCertificatesResponse(BaseModel):
    items: List[CertificateListItem]
    total: int
    page: int
    page_size: int
    total_pages: int
    degrees: List[str] = []


class CertificateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    certificate_id: str
    student_name: str
    student_id: str
    degree: str
    department: str
    institution_name: str
    graduation_year: int
    certificate_type: str
    issue_date: str
    remarks: Optional[str] = None
    certificate_hash: str
    blockchain_tx_hash: str
    block_number: Optional[int] = None
    gas_used: Optional[int] = None
    status: str = "ISSUED"
    revoked: bool
    revoked_at: Optional[datetime] = None
    revocation_tx_hash: Optional[str] = None
    issuer_wallet: Optional[str] = None
    created_at: datetime
    verification_url: str


# Verification schemas
class VerifyResponse(BaseModel):
    # Status: "VALID" | "INVALID" | "REVOKED" | "NOT_FOUND" | "BLOCKCHAIN_UNAVAILABLE" | "ERROR"
    status: str
    is_authentic: bool
    certificate_id: Optional[str] = None
    hash_matches: bool
    is_revoked: bool
    issuer_authorized: Optional[bool] = None
    blockchain_available: bool = True
    issuer_address: Optional[str] = None
    institution_name: Optional[str] = None
    student_name: Optional[str] = None
    degree: Optional[str] = None
    graduation_year: Optional[int] = None
    issue_date: Optional[str] = None
    issued_at: Optional[int] = None
    issued_at_iso: Optional[str] = None
    revoked_at_iso: Optional[str] = None
    verified_at: str
    onchain_hash: Optional[str] = None
    calculated_hash: Optional[str] = None
    block_number: Optional[int] = None
    message: str
    tx_hash: Optional[str] = None


# Blockchain Explorer schemas
class TransactionDetailResponse(BaseModel):
    tx_hash: str
    block_number: Optional[int] = None
    from_address: Optional[str] = None
    to_address: Optional[str] = None
    gas_used: Optional[int] = None
    status: Optional[int] = None
    timestamp: Optional[int] = None
    confirmations: Optional[int] = None


class BlockchainStatusResponse(BaseModel):
    connected: bool
    rpc_url: str
    network_name: str
    chain_id: Optional[int] = None
    is_local_dev: bool = True
    latest_block: int
    contract_address: str
    contract_loaded: bool
    issuer_wallet: str
    issuer_authorized_onchain: Optional[bool] = None
    block_explorer_url: Optional[str] = None


class ExplorerTransactionItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    certificate_id: str
    transaction_hash: str
    transaction_type: str
    block_number: int
    from_address: Optional[str] = None
    to_address: Optional[str] = None
    gas_used: Optional[int] = None
    status: str = "CONFIRMED"
    timestamp: datetime


class PaginatedTransactionsResponse(BaseModel):
    items: List[ExplorerTransactionItem]
    total: int
    page: int
    page_size: int
    total_pages: int


# Activity Log schemas
class ActivityLogItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    actor_email: Optional[str] = None
    action: str
    resource_id: Optional[str] = None
    status: str
    details: Optional[str] = None
    created_at: datetime


class PaginatedActivityResponse(BaseModel):
    items: List[ActivityLogItem]
    total: int
    page: int
    page_size: int
    total_pages: int


# Analytics & Stats schemas
class MonthlyTrendPoint(BaseModel):
    month: str
    issued: int
    revoked: int


class CategoryCount(BaseModel):
    name: str
    count: int


class DashboardStatsResponse(BaseModel):
    total_certificates: int
    valid_certificates: int
    revoked_certificates: int
    issued_this_month: int
    total_transactions: int
    institution_authorized: bool
    institution_name: str
    blockchain_connected: bool
    network_name: str
    chain_id: Optional[int] = None
    latest_block: int
    contract_address: str
    institution_wallet: str
    monthly_trends: List[MonthlyTrendPoint] = []
    degree_distribution: List[CategoryCount] = []
    status_distribution: List[CategoryCount] = []
    recent_activity: List[ActivityLogItem] = []
