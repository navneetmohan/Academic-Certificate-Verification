import os
import secrets
from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Centralized application settings loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../.env")),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Environment
    ENVIRONMENT: str = "development"  # development | production | test
    APP_NAME: str = "CertLedger Verification API"
    APP_VERSION: str = "2.0.0"

    # Database
    DATABASE_URL: str = "sqlite:///./certificates.db"

    # Blockchain
    BLOCKCHAIN_RPC_URL: str = "http://127.0.0.1:8545"
    CONTRACT_ADDRESS: str = ""
    DEFAULT_INSTITUTION_WALLET: str = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
    ISSUER_PRIVATE_KEY: str = ""
    BLOCKCHAIN_TX_TIMEOUT: int = 60
    BLOCK_EXPLORER_URL: str = ""  # Optional e.g. https://sepolia.etherscan.io

    # Seed Admin (development / initial setup)
    DEFAULT_INSTITUTION_NAME: str = "Metropolitan State University"
    DEFAULT_INSTITUTION_EMAIL: str = "admin@university.edu"
    DEFAULT_INSTITUTION_PASSWORD: str = "adminpassword123"

    # Auth & JWT
    JWT_SECRET: str = ""
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    COOKIE_NAME: str = "certledger_session"
    COOKIE_SECURE: bool = False  # Set True in HTTPS production
    COOKIE_SAMESITE: str = "lax"

    # Storage & URLs
    CERTIFICATE_STORAGE_PATH: str = os.path.abspath(
        os.path.join(os.path.dirname(__file__), "../../../certificates")
    )
    FRONTEND_URL: str = "http://localhost:5173"
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://localhost"

    # Upload & Rate Limiting
    MAX_UPLOAD_SIZE_MB: int = 10
    RATE_LIMIT_AUTH_PER_MINUTE: int = 20
    RATE_LIMIT_VERIFY_PER_MINUTE: int = 60

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip() and o.strip() != "*"]

    @property
    def max_upload_size_bytes(self) -> int:
        return self.MAX_UPLOAD_SIZE_MB * 1024 * 1024

    def get_jwt_secret(self) -> str:
        if self.JWT_SECRET and len(self.JWT_SECRET) >= 16:
            return self.JWT_SECRET
        if self.ENVIRONMENT == "production":
            raise RuntimeError("JWT_SECRET must be set to a strong secret (>=16 chars) in production.")
        # Ephemeral dev fallback if not provided in .env
        if not self._ephemeral_secret:
            object.__setattr__(self, "_ephemeral_secret", secrets.token_urlsafe(32))
        return self._ephemeral_secret

    _ephemeral_secret: str = ""


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
