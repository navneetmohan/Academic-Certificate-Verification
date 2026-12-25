import logging
import bcrypt
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker
from app.core.config import settings
from app.models.models import Base, Institution

logger = logging.getLogger(__name__)

DATABASE_URL = settings.DATABASE_URL

connect_args = {}
if DATABASE_URL.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

engine = create_engine(DATABASE_URL, connect_args=connect_args, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _apply_schema_migrations():
    """Safely adds new columns to existing tables when upgrading an older database."""
    inspector = inspect(engine)
    migrations = {
        "institutions": [
            ("role", "VARCHAR(32) NOT NULL DEFAULT 'admin'"),
            ("updated_at", "DATETIME"),
        ],
        "certificates": [
            ("remarks", "TEXT"),
            ("block_number", "INTEGER"),
            ("gas_used", "INTEGER"),
            ("status", "VARCHAR(32) NOT NULL DEFAULT 'ISSUED'"),
            ("revoked_at", "DATETIME"),
            ("revocation_tx_hash", "VARCHAR(66)"),
        ],
        "blockchain_transactions": [
            ("from_address", "VARCHAR(42)"),
            ("to_address", "VARCHAR(42)"),
            ("gas_used", "INTEGER"),
            ("status", "VARCHAR(32) NOT NULL DEFAULT 'CONFIRMED'"),
        ],
    }

    with engine.begin() as conn:
        existing_tables = inspector.get_table_names()
        for table_name, cols in migrations.items():
            if table_name not in existing_tables:
                continue
            existing_cols = {c["name"] for c in inspector.get_columns(table_name)}
            for col_name, col_def in cols:
                if col_name not in existing_cols:
                    logger.info(f"Migrating table {table_name}: adding column {col_name}")
                    conn.execute(text(f"ALTER TABLE {table_name} ADD COLUMN {col_name} {col_def}"))

        # Sync status column for any pre-existing revoked rows
        if "certificates" in existing_tables:
            conn.execute(
                text("UPDATE certificates SET status = 'REVOKED' WHERE revoked = 1 AND status != 'REVOKED'")
            )


def init_db():
    Base.metadata.create_all(bind=engine)
    _apply_schema_migrations()

    db = SessionLocal()
    try:
        default_email = settings.DEFAULT_INSTITUTION_EMAIL
        existing = db.query(Institution).filter(Institution.email == default_email).first()
        if not existing:
            default_wallet = settings.DEFAULT_INSTITUTION_WALLET
            default_password = settings.DEFAULT_INSTITUTION_PASSWORD
            hashed_pwd = bcrypt.hashpw(default_password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

            admin_inst = Institution(
                name=settings.DEFAULT_INSTITUTION_NAME,
                wallet_address=default_wallet,
                email=default_email,
                hashed_password=hashed_pwd,
                role="admin",
                is_authorized=True,
            )
            db.add(admin_inst)
            db.commit()
            logger.info(f"Initialized default institution: {admin_inst.name} ({admin_inst.email})")
    finally:
        db.close()
