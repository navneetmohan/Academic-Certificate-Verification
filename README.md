# CertLedger — Blockchain-Based Academic Certificate Verification System

CertLedger is an enterprise-oriented, tamper-evident academic credential issuance and verification platform powered by a hybrid on-chain/off-chain architecture: Ethereum EVM smart contracts (Solidity `^0.8.20`), Python (FastAPI), ReportLab PDF generation, deterministic SHA-256 hashing, and a React 18 / Tailwind CSS enterprise dashboard.

---

## 1. Problem Statement

1. **Credential Forgery & Degree Mills**: Static PDFs and paper diplomas are trivial to forge or alter.
2. **Slow Manual Verification**: Traditional registrar verification takes days or weeks.
3. **Public Ledger Privacy Violations**: Storing student PII (names, grades, IDs) on a public blockchain violates GDPR and FERPA.
4. **Post-Issuance Fraud**: Without an on-chain revocation mechanism, compromised or rescinded credentials remain indistinguishable from valid ones.

---

## 2. Key Features

- **Hybrid Zero-PII Architecture**: Only 32-byte SHA-256 document fingerprints, issuer wallet addresses, timestamps, and revocation flags are stored on-chain; student PII remains strictly off-chain.
- **Certificate Issuance Studio**: Live academic diploma preview with real-time QR code, client/server validation, duplicate certificate detection, and atomic blockchain-first issuance (no DB record is created if the blockchain transaction fails).
- **Certificate Registry**: Server-side paginated, searchable, sortable, and filterable registry (status, degree, date range) with PDF download and on-chain revocation.
- **Public Verification Portal**: Unauthenticated verification by Certificate ID, drag-and-drop PDF upload (server-side SHA-256 computation), or QR code URL (`/verify/:id`), reporting 6 distinct states (`VALID`, `REVOKED`, `INVALID`, `NOT_FOUND`, `BLOCKCHAIN_UNAVAILABLE`, `ERROR`) and a 4-pillar trust matrix.
- **Institution Admin Dashboard**: Live KPIs, monthly issuance trends, status/degree distribution charts, and real-time operational activity logs.
- **Blockchain Explorer**: Network telemetry, chain ID & local/public network distinction, contract inspection, transaction history, gas/block details, and configurable external block explorer links.
- **Security Hardening**: HttpOnly cookie + Bearer JWT authentication, sliding-window rate limiting, strict CORS, PDF magic-byte (`%PDF-`) and size validation, and institution-scoped authorization.

---

## 3. Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Recharts, `qrcode.react`, Lucide React, Axios, React Router v6, Vitest + React Testing Library.
- **Backend**: Python 3.10+, FastAPI, SQLAlchemy, Pydantic v2 & `pydantic-settings`, Web3.py, ReportLab, QRCode, Bcrypt, Python-JOSE.
- **Blockchain**: Solidity `^0.8.20`, Hardhat, OpenZeppelin Contracts v5 (`Ownable`), Ethers.js v6.
- **Database**: SQLite (default local development with automatic schema migrations) and PostgreSQL (`docker-compose.yml`).

---

## 4. Architecture

```mermaid
flowchart TD
    subgraph Clients ["Actors & Clients"]
        A["Institution Admin"] -->|Issue & Revoke| B["React 18 Enterprise Dashboard"]
        L["Student Graduate"] -->|Share PDF / QR| M["Employer / Verifier"]
        M -->|Upload PDF / Enter ID / Scan QR| B
    end

    subgraph Backend ["FastAPI Application (Port 8000)"]
        B --> C["REST API Gateway (/api)"]
        C --> G["Auth & Rate Limit Middleware"]
        C --> D["ReportLab PDF Engine"]
        D -->|Canonical PDF + QR| F["SHA-256 Hashing Engine"]
        C --> H["Verification Service"]
        F --> I["Web3.py Blockchain Client"]
    end

    subgraph Storage ["Off-Chain Persistence"]
        C --> J[("SQLite / PostgreSQL")]
        D --> K["Certificate PDF Storage"]
    end

    subgraph Ledger ["On-Chain Immutable Layer (Port 8545)"]
        I -->|Sign Tx| N["AcademicCertificateRegistry.sol"]
        H -->|Zero-Gas View Query| N
        N --> O["Ethereum EVM / Hardhat Node"]
    end
```

---

## 5. Installation & Configuration

### Prerequisites
- Node.js v18+
- Python 3.10+

### Environment Configuration
Copy `.env.example` to `.env` and configure your secrets before running:
```bash
cp .env.example .env
```
Key variables:
- `ENVIRONMENT`: `development` or `production`
- `DATABASE_URL`: `sqlite:///./certificates.db` or PostgreSQL URI
- `BLOCKCHAIN_RPC_URL`: `http://127.0.0.1:8545`
- `CONTRACT_ADDRESS`: Deployed `AcademicCertificateRegistry` address
- `ISSUER_PRIVATE_KEY`: Authorized issuer wallet key (never commit production keys)
- `JWT_SECRET`: Strong random secret (`>= 16` chars, required in production)
- `FRONTEND_URL`: Public frontend base URL used in generated QR codes
- `CORS_ORIGINS`: Comma-separated allowed origins
- `BLOCK_EXPLORER_URL`: Optional block explorer base URL for public networks

---

## 6. Running the Application

### 1. Start Blockchain Node & Deploy Contract
```bash
cd blockchain
npm install
npx hardhat node
```
In a second terminal:
```bash
cd blockchain
npx hardhat run scripts/deploy.js --network localhost
```

### 2. Start Backend API
```bash
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
Swagger API docs are available at `http://127.0.0.1:8000/docs`.

### 3. Start Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend is available at `http://localhost:5173`.

---

## 7. API Endpoints Overview

- `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/change-password`
- `POST /api/certificates`, `GET /api/certificates` (paginated & filtered), `GET /api/certificates/{id}`, `GET /api/certificates/{id}/download`, `POST /api/certificates/{id}/revoke`, `GET /api/certificates/{id}/status`
- `GET /api/verify/{id}`, `POST /api/verify` (PDF upload), `POST /api/verify/tamper-test/{id}`
- `GET /api/blockchain/status`, `GET /api/blockchain/transactions`, `GET /api/blockchain/transaction/{tx_hash}`
- `GET /api/stats`, `GET /api/activity`, `GET /api/institution`, `PATCH /api/institution`

---

## 8. Testing

### Smart Contract Tests
```bash
cd blockchain
npx hardhat test
```

### Backend Tests
```bash
cd backend
.\.venv\Scripts\python -m pytest -v
```

### Frontend Tests
```bash
cd frontend
npm test
```

### End-to-End Integration Demo
With the Hardhat node, deployed contract, and backend running:
```bash
.\backend\.venv\Scripts\python scripts/e2e_demo.py
```

---

## 9. Security Considerations & Known Limitations

- **Off-Chain Availability**: The blockchain stores only SHA-256 hashes; PDF files are stored locally in `certificates/` (production deployments should use object storage or IPFS).
- **Development Keys**: Default `.env.example` values reference local Hardhat test accounts. Always replace `ISSUER_PRIVATE_KEY`, `JWT_SECRET`, and `DEFAULT_INSTITUTION_PASSWORD` in production.
- **Single-Node Localnet**: Local testing uses Hardhat (`chainId: 31337`); production deployments should target a public testnet/mainnet or permissioned consortium with KMS/HSM key management.
