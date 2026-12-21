import pytest
import jwt
from app.core.config import settings

@pytest.mark.asyncio
async def test_register_pharmacy_and_login_flow(client):
    # 0. Standalone individual signup endpoint must not exist
    standalone_res = await client.post("/api/v1/auth/register", json={
        "email": "solo@example.com",
        "password": "StrongPassword123!",
        "full_name": "Solo User",
    })
    assert standalone_res.status_code == 404

    # 1. Register Pharmacy (Organization) + Owner atomically
    reg_payload = {
        "pharmacy_name": "Jane Community Pharmacy",
        "license_number": "LIC-JANE-001",
        "country": "United States",
        "address": "42 Oak Street",
        "phone": "(555) 123-4567",
        "full_name": "Jane Pharmacist",
        "email": "pharmacist.jane@example.com",
        "password": "StrongPassword123!",
    }
    reg_res = await client.post("/api/v1/auth/register-pharmacy", json=reg_payload)
    assert reg_res.status_code == 201
    reg_data = reg_res.json()
    assert "access_token" in reg_data
    assert "pharmacy_id" in reg_data
    pharmacy_id = reg_data["pharmacy_id"]

    # 2. Duplicate email should fail (409 Conflict)
    dup_email_res = await client.post("/api/v1/auth/register-pharmacy", json={
        **reg_payload,
        "license_number": "LIC-JANE-002",
    })
    assert dup_email_res.status_code == 409

    # 3. Duplicate license number should fail (409 Conflict)
    dup_license_res = await client.post("/api/v1/auth/register-pharmacy", json={
        **reg_payload,
        "email": "other.owner@example.com",
    })
    assert dup_license_res.status_code == 409

    # 4. Login with wrong password should fail (401 Unauthorized)
    wrong_login = await client.post(
        "/api/v1/auth/login",
        json={"email": "pharmacist.jane@example.com", "password": "WrongPassword"},
    )
    assert wrong_login.status_code == 401

    # 5. Login with correct password
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": "pharmacist.jane@example.com", "password": "StrongPassword123!"},
    )
    assert login_res.status_code == 200
    token_data = login_res.json()
    token = token_data["access_token"]
    assert token_data["pharmacy_id"] == pharmacy_id

    # Verify JWT valid for up to 24 hours, includes sub/jti/iat/exp, and omits tenant/role claims
    decoded = jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
    assert "pharmacy_id" not in decoded
    assert "role" not in decoded
    assert isinstance(decoded.get("sub"), str) and len(decoded["sub"]) > 0
    assert isinstance(decoded.get("jti"), str) and len(decoded["jti"]) > 0
    assert decoded["exp"] - decoded["iat"] <= 86400

    # 6. Access profile /auth/me and verify auto-assigned currency from country
    headers = {"Authorization": f"Bearer {token}"}
    me_res = await client.get("/api/v1/auth/me", headers=headers)
    assert me_res.status_code == 200
    me_data = me_res.json()
    assert me_data["email"] == "pharmacist.jane@example.com"
    assert me_data["pharmacy_id"] == pharmacy_id
    assert me_data["role"] == "Owner"

    pharm_detail = await client.get(f"/api/v1/pharmacies/{pharmacy_id}", headers=headers)
    assert pharm_detail.status_code == 200
    assert pharm_detail.json()["country"] == "United States"
    assert pharm_detail.json()["currency"] == "USD"

    # 7. Owner cannot create a second pharmacy (strictly 1 pharmacy per Owner)
    second_pharm = await client.post(
        "/api/v1/pharmacies",
        json={"name": "Second Pharmacy", "license_number": "LIC-JANE-999"},
        headers=headers,
    )
    assert second_pharm.status_code == 403

    # 8. Strict request schemas reject unknown fields (422)
    extra_login = await client.post(
        "/api/v1/auth/login",
        json={
            "email": "pharmacist.jane@example.com",
            "password": "StrongPassword123!",
            "unexpected_field": True,
        },
    )
    assert extra_login.status_code == 422

    # 9. Update pharmacy address and phone (Owner/Manager)
    patch_pharm = await client.patch(
        f"/api/v1/pharmacies/{pharmacy_id}",
        json={"address": "88 Pine Avenue", "phone": "+1 555 987 6543"},
        headers=headers,
    )
    assert patch_pharm.status_code == 200
    assert patch_pharm.json()["address"] == "88 Pine Avenue"
    assert patch_pharm.json()["phone"] == "+1 555 987 6543"

    # 10. Change password rejects wrong current password and updates on valid request
    bad_pw = await client.post(
        "/api/v1/auth/change-password",
        json={"current_password": "WrongPassword", "new_password": "NewPassword456!"},
        headers=headers,
    )
    assert bad_pw.status_code == 400

    ok_pw = await client.post(
        "/api/v1/auth/change-password",
        json={"current_password": "StrongPassword123!", "new_password": "NewPassword456!"},
        headers=headers,
    )
    assert ok_pw.status_code == 200

    new_login = await client.post(
        "/api/v1/auth/login",
        json={"email": "pharmacist.jane@example.com", "password": "NewPassword456!"},
    )
    assert new_login.status_code == 200

@pytest.mark.asyncio
async def test_auth_me_requires_valid_token(client):
    res = await client.get("/api/v1/auth/me")
    assert res.status_code == 401

    invalid_token_res = await client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer invalid_garbage_token"},
    )
    assert invalid_token_res.status_code == 401

@pytest.mark.asyncio
async def test_dev_login_endpoint_removed(client):
    res = await client.post("/api/v1/auth/dev-login")
    assert res.status_code == 404
