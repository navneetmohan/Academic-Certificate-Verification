import io
from unittest.mock import patch
from fastapi.testclient import TestClient
from app.main import app
from app.utils.pdf_generator import generate_certificate_pdf
from app.utils.hashing import compute_sha256
from app.blockchain.client import BlockchainUnavailableError

client = TestClient(app)


def _login_headers():
    res = client.post(
        "/api/auth/login",
        json={"email": "admin@university.edu", "password": "adminpassword123"},
    )
    assert res.status_code == 200
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_root_endpoint():
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "online"


def test_auth_login_successful_and_cookie_set():
    response = client.post(
        "/api/auth/login",
        json={"email": "admin@university.edu", "password": "adminpassword123"},
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["institution"]["email"] == "admin@university.edu"
    assert "certledger_session" in response.cookies


def test_auth_login_invalid_password():
    response = client.post(
        "/api/auth/login",
        json={"email": "admin@university.edu", "password": "wrongpassword"},
    )
    assert response.status_code == 401


def test_protected_routes_require_auth():
    anon_client = TestClient(app)
    assert anon_client.get("/api/certificates").status_code == 401
    assert anon_client.get("/api/stats").status_code == 401
    assert anon_client.get("/api/activity").status_code == 401
    assert anon_client.get("/api/institution").status_code == 401


def test_auth_logout_clears_cookie():
    c = TestClient(app)
    res = c.post(
        "/api/auth/login",
        json={"email": "admin@university.edu", "password": "adminpassword123"},
    )
    assert res.status_code == 200
    assert c.get("/api/auth/me").status_code == 200
    logout_res = c.post("/api/auth/logout")
    assert logout_res.status_code == 200
    assert c.get("/api/auth/me").status_code == 401


def test_get_current_user_authenticated():
    headers = _login_headers()
    res = client.get("/api/auth/me", headers=headers)
    assert res.status_code == 200
    assert res.json()["email"] == "admin@university.edu"


@patch("app.services.certificate_service.blockchain_service.issue_certificate")
def test_issue_duplicate_pdf_verify_tamper_and_revoke(mock_issue):
    headers = _login_headers()
    mock_issue.return_value = {
        "tx_hash": "0x" + "ab" * 32,
        "block_number": 42,
        "gas_used": 120000,
        "issuer": "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
        "to_address": "0x5FbDB2315678afecb367f032d93F642f64180aa3",
    }

    payload = {
        "student_name": "Ada Lovelace",
        "student_id": "MSU-TEST-101",
        "degree": "Bachelor of Science in Mathematics",
        "department": "Department of Mathematics",
        "graduation_year": 2026,
        "certificate_type": "Bachelor of Science Degree",
        "remarks": "First Class Honors",
    }

    # 1. Issue certificate
    res = client.post("/api/certificates", json=payload, headers=headers)
    assert res.status_code == 201
    cert = res.json()
    cert_id = cert["certificate_id"]
    cert_hash = cert["certificate_hash"]
    assert cert["block_number"] == 42
    assert cert["remarks"] == "First Class Honors"

    # 2. Duplicate issuance should return 409 Conflict
    dup = client.post("/api/certificates", json=payload, headers=headers)
    assert dup.status_code == 409

    # 3. Download PDF
    dl = client.get(f"/api/certificates/{cert_id}/download", headers=headers)
    assert dl.status_code == 200
    pdf_bytes = dl.content
    assert pdf_bytes.startswith(b"%PDF-")
    assert compute_sha256(pdf_bytes) == cert_hash

    # 4. Verify uploaded authentic PDF
    with patch("app.services.verification_service.blockchain_service.get_certificate_status") as mock_status, \
         patch("app.services.verification_service.blockchain_service.is_authorized_issuer", return_value=True):
        mock_status.return_value = {
            "exists": True,
            "certificate_hash": cert_hash,
            "issuer": "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
            "issued_at": 1727180000,
            "revoked": False,
        }
        v_res = client.post(
            "/api/verify",
            files={"file": ("cert.pdf", io.BytesIO(pdf_bytes), "application/pdf")},
            data={"certificate_id": cert_id},
        )
        assert v_res.status_code == 200
        assert v_res.json()["status"] == "VALID"
        assert v_res.json()["is_authentic"] is True
        assert v_res.json()["issuer_authorized"] is True

        # 5. Tamper test: alter 1 byte
        tampered = bytearray(pdf_bytes)
        tampered[120] = (tampered[120] + 1) % 256
        t_res = client.post(
            "/api/verify",
            files={"file": ("tampered.pdf", io.BytesIO(bytes(tampered)), "application/pdf")},
            data={"certificate_id": cert_id},
        )
        assert t_res.status_code == 200
        assert t_res.json()["status"] == "INVALID"
        assert t_res.json()["hash_matches"] is False

    # 6. Revoke certificate
    with patch("app.services.certificate_service.blockchain_service.revoke_certificate") as mock_revoke:
        mock_revoke.return_value = {
            "tx_hash": "0x" + "cd" * 32,
            "block_number": 43,
            "gas_used": 65000,
            "issuer": "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
            "to_address": "0x5FbDB2315678afecb367f032d93F642f64180aa3",
        }
        r_res = client.post(f"/api/certificates/{cert_id}/revoke", headers=headers)
        assert r_res.status_code == 200
        assert r_res.json()["revoked"] is True
        assert r_res.json()["status"] == "REVOKED"


@patch("app.services.certificate_service.blockchain_service.issue_certificate")
def test_blockchain_failure_does_not_create_db_record(mock_issue):
    headers = _login_headers()
    mock_issue.side_effect = BlockchainUnavailableError("Node down")

    payload = {
        "student_name": "Grace Hopper",
        "student_id": "MSU-TEST-FAIL",
        "degree": "Ph.D. in Computer Science",
        "department": "Computer Science",
        "graduation_year": 2026,
    }
    res = client.post("/api/certificates", json=payload, headers=headers)
    assert res.status_code == 503

    listing = client.get("/api/certificates", headers=headers, params={"search": "MSU-TEST-FAIL"})
    assert listing.status_code == 200
    assert listing.json()["total"] == 0


def test_invalid_pdf_upload_rejected():
    res = client.post(
        "/api/verify",
        files={"file": ("fake.pdf", io.BytesIO(b"NOT A REAL PDF"), "application/pdf")},
    )
    assert res.status_code == 400
    assert "missing %PDF-" in res.json()["detail"]


@patch("app.services.verification_service.blockchain_service.get_certificate_status")
def test_verify_blockchain_unavailable_state(mock_get_status):
    mock_get_status.side_effect = BlockchainUnavailableError("RPC unreachable")
    res = client.get("/api/verify/CERT-2026-0001")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "BLOCKCHAIN_UNAVAILABLE"
    assert data["is_authentic"] is False
    assert data["blockchain_available"] is False


@patch("app.services.verification_service.blockchain_service.get_certificate_status")
def test_verify_non_existent_certificate(mock_get_status):
    mock_get_status.return_value = {
        "exists": False,
        "certificate_hash": None,
        "issuer": None,
        "issued_at": 0,
        "revoked": False,
    }
    res = client.get("/api/verify/CERT-9999-9999")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "NOT_FOUND"
    assert data["is_authentic"] is False


def test_pdf_generation_magic_bytes():
    pdf_bytes = generate_certificate_pdf(
        certificate_id="CERT-TEST-0001",
        student_name="Alexander Hamilton",
        student_id="STU-88219",
        degree="Master of Science in Information Security",
        department="Computer Science",
        institution_name="Metropolitan State University",
        graduation_year=2026,
        issue_date="2026-09-24",
    )
    assert pdf_bytes is not None
    assert len(pdf_bytes) > 1000
    assert pdf_bytes.startswith(b"%PDF-")
    cert_hash = compute_sha256(pdf_bytes)
    assert cert_hash.startswith("0x")
    assert len(cert_hash) == 66
