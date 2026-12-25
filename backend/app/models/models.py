import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, Index
from sqlalchemy.orm import declarative_base, relationship

Base = declarative_base()


class Institution(Base):
    __tablename__ = "institutions"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    wallet_address = Column(String(42), unique=True, index=True, nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(32), default="admin", nullable=False)
    is_authorized = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    certificates = relationship("Certificate", back_populates="institution")
    activity_logs = relationship("ActivityLog", back_populates="institution")


class Certificate(Base):
    __tablename__ = "certificates"

    id = Column(Integer, primary_key=True, index=True)
    certificate_id = Column(String(64), unique=True, index=True, nullable=False)
    student_name = Column(String(255), nullable=False)
    student_id = Column(String(100), nullable=False, index=True)
    degree = Column(String(255), nullable=False, index=True)
    department = Column(String(255), nullable=False)
    institution_id = Column(Integer, ForeignKey("institutions.id"), nullable=False, index=True)
    graduation_year = Column(Integer, nullable=False, index=True)
    certificate_type = Column(String(100), default="Degree Certificate")
    issue_date = Column(String(50), nullable=False, index=True)
    remarks = Column(Text, nullable=True)
    file_path = Column(String(512), nullable=False)
    certificate_hash = Column(String(66), nullable=False, index=True)  # 0x + 64 hex chars
    blockchain_tx_hash = Column(String(66), nullable=False)
    block_number = Column(Integer, nullable=True)
    gas_used = Column(Integer, nullable=True)
    status = Column(String(32), default="ISSUED", nullable=False, index=True)  # PENDING | ISSUED | REVOKED | FAILED
    revoked = Column(Boolean, default=False, index=True)
    revoked_at = Column(DateTime, nullable=True)
    revocation_tx_hash = Column(String(66), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow, index=True)

    institution = relationship("Institution", back_populates="certificates")
    transactions = relationship("BlockchainTransaction", back_populates="certificate")

    __table_args__ = (
        Index("ix_cert_inst_created", "institution_id", "created_at"),
        Index("ix_cert_dedup", "institution_id", "student_id", "degree", "graduation_year"),
    )


class BlockchainTransaction(Base):
    __tablename__ = "blockchain_transactions"

    id = Column(Integer, primary_key=True, index=True)
    certificate_id = Column(String(64), ForeignKey("certificates.certificate_id"), nullable=False, index=True)
    transaction_hash = Column(String(66), unique=True, index=True, nullable=False)
    transaction_type = Column(String(50), nullable=False, index=True)  # 'ISSUE' or 'REVOKE'
    block_number = Column(Integer, nullable=False)
    from_address = Column(String(42), nullable=True)
    to_address = Column(String(42), nullable=True)
    gas_used = Column(Integer, nullable=True)
    status = Column(String(32), default="CONFIRMED", nullable=False)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow, index=True)

    certificate = relationship("Certificate", back_populates="transactions")


class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id = Column(Integer, primary_key=True, index=True)
    institution_id = Column(Integer, ForeignKey("institutions.id"), nullable=True, index=True)
    actor_email = Column(String(255), nullable=True)
    action = Column(String(64), nullable=False, index=True)
    resource_id = Column(String(64), nullable=True, index=True)
    status = Column(String(32), default="SUCCESS", nullable=False)  # SUCCESS | WARNING | ERROR
    details = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow, index=True)

    institution = relationship("Institution", back_populates="activity_logs")
