import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.database.database import init_db
from app.blockchain.client import blockchain_service
from app.api.auth import router as auth_router
from app.api.certificates import router as certificates_router
from app.api.verify import router as verify_router
from app.api.blockchain import router as blockchain_router
from app.api.stats import router as stats_router
from app.api.activity import router as activity_router
from app.api.institution import router as institution_router

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("certledger")


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Initializing database tables and schema migrations...")
    init_db()

    if blockchain_service.is_connected():
        chain = blockchain_service.get_chain_info()
        logger.info(
            f"Connected to Blockchain node ({chain['network_name']}, chainId={chain['chain_id']}) at {blockchain_service.rpc_url}"
        )
        logger.info(f"Contract Address: {blockchain_service.contract_address or 'Pending Deployment'}")
    else:
        logger.warning(f"Could not connect to blockchain at {blockchain_service.rpc_url}")

    yield
    logger.info("Shutting down CertLedger API...")


app = FastAPI(
    title="CertLedger — Academic Certificate Verification API",
    description="Enterprise hybrid on-chain/off-chain academic credential issuance and verification service.",
    version=settings.APP_VERSION,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Requested-With"],
)

app.include_router(auth_router, prefix="/api")
app.include_router(certificates_router, prefix="/api")
app.include_router(verify_router, prefix="/api")
app.include_router(blockchain_router, prefix="/api")
app.include_router(stats_router, prefix="/api")
app.include_router(activity_router, prefix="/api")
app.include_router(institution_router, prefix="/api")


@app.get("/", tags=["Health"])
def read_root():
    return {
        "service": "Blockchain Academic Certificate Verification API",
        "version": settings.APP_VERSION,
        "status": "online",
        "blockchain_connected": blockchain_service.is_connected(),
        "contract_address": blockchain_service.contract_address or "Not Configured",
        "docs_url": "/docs",
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
