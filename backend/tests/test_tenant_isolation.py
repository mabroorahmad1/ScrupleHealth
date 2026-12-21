from bson import ObjectId
import pytest

@pytest.mark.asyncio
async def test_tenant_isolation_attack_suite(client, test_db):
    # 1. Register Organization Alpha + Owner A
    alpha_res = await client.post("/api/v1/auth/register-pharmacy", json={
        "pharmacy_name": "Alpha Care Pharmacy",
        "license_number": "LIC-ALPHA-001",
        "country": "Pakistan",
        "address": "10 Alpha Street",
        "full_name": "Alice Alpha",
        "email": "owner.alpha@example.com",
        "password": "PasswordAlpha123!",
    })
    assert alpha_res.status_code == 201
    alpha_id = alpha_res.json()["pharmacy_id"]
    headers_a = {"Authorization": f"Bearer {alpha_res.json()['access_token']}"}

    # 2. Register Organization Beta + Owner B
    beta_res = await client.post("/api/v1/auth/register-pharmacy", json={
        "pharmacy_name": "Beta Health Pharmacy",
        "license_number": "LIC-BETA-002",
        "country": "United Kingdom",
        "address": "20 Beta Avenue",
        "full_name": "Bob Beta",
        "email": "owner.beta@example.com",
        "password": "PasswordBeta123!",
    })
    assert beta_res.status_code == 201
    beta_id = beta_res.json()["pharmacy_id"]
    headers_b = {"Authorization": f"Bearer {beta_res.json()['access_token']}"}

    # --- REQ-08 STRICT ORGANIZATION ISOLATION ATTACK SUITE ---
    # Attack 1: Owner A attempts to access Pharmacy Beta details
    attack_1 = await client.get(f"/api/v1/pharmacies/{beta_id}", headers=headers_a)
    assert attack_1.status_code == 404, "Cross-tenant access must return 404 Not Found"

    # Attack 2: Owner B attempts to access Pharmacy Alpha details
    attack_2 = await client.get(f"/api/v1/pharmacies/{alpha_id}", headers=headers_b)
    assert attack_2.status_code == 404, "Cross-tenant access must return 404 Not Found"

    # Attack 3: Owner A attempts to list members of Pharmacy Beta
    attack_3 = await client.get(f"/api/v1/pharmacies/{beta_id}/members", headers=headers_a)
    assert attack_3.status_code == 404, "Cross-tenant member enumeration must return 404 Not Found"

    # Attack 4: Owner A attempts to inject a member into Pharmacy Beta
    attack_4 = await client.post(
        f"/api/v1/pharmacies/{beta_id}/members",
        json={
            "full_name": "Rogue User",
            "email": "rogue@example.com",
            "password": "RoguePassword123!",
            "role": "Manager",
        },
        headers=headers_a,
    )
    assert attack_4.status_code == 404, "Cross-tenant member injection must return 404 Not Found"

    # Attack 5: Owner B attempts to register Owner A's email as a member of Pharmacy Beta
    attack_5 = await client.post(
        f"/api/v1/pharmacies/{beta_id}/members",
        json={
            "full_name": "Duplicate Email",
            "email": "owner.alpha@example.com",
            "password": "AnotherPassword123!",
            "role": "Pharmacist",
        },
        headers=headers_b,
    )
    assert attack_5.status_code == 409, "Users belong strictly to one organization"

    # Attack 6: Owner A creates a product; Owner B cannot see or access it
    prod_res = await client.post(
        f"/api/v1/pharmacies/{alpha_id}/products",
        json={
            "name": "Alpha Exclusive Med",
            "sku": "ALP-001",
            "barcode": "900000000001",
            "unit_price": 20.0,
            "reorder_threshold": 5,
        },
        headers=headers_a,
    )
    assert prod_res.status_code == 201
    prod_id = prod_res.json()["id"]

    # Verify all stored IDs in MongoDB are BSON ObjectIds
    stored_user = await test_db.users.find_one({"email": "owner.alpha@example.com"})
    stored_membership = await test_db.memberships.find_one({"user_id": stored_user["_id"]})
    stored_product = await test_db.products.find_one({"sku": "ALP-001"})
    assert isinstance(stored_user["pharmacy_id"], ObjectId)
    assert isinstance(stored_membership["pharmacy_id"], ObjectId)
    assert isinstance(stored_membership["user_id"], ObjectId)
    assert isinstance(stored_product["pharmacy_id"], ObjectId)

    attack_6 = await client.get(f"/api/v1/pharmacies/{alpha_id}/products/{prod_id}", headers=headers_b)
    assert attack_6.status_code == 404

    # Attack 7: Unauthenticated access attempt
    attack_7 = await client.get(f"/api/v1/pharmacies/{alpha_id}")
    assert attack_7.status_code == 401

@pytest.mark.asyncio
async def test_role_based_access_control(client):
    # Setup Organization + Owner
    owner_res = await client.post("/api/v1/auth/register-pharmacy", json={
        "pharmacy_name": "CarePlus Pharmacy",
        "license_number": "LIC-CARE-777",
        "country": "Canada",
        "address": "77 CarePlus Way",
        "full_name": "Oliver Owner",
        "email": "owner@careplus.com",
        "password": "OwnerPassword123!",
    })
    assert owner_res.status_code == 201
    pharm_id = owner_res.json()["pharmacy_id"]
    owner_headers = {"Authorization": f"Bearer {owner_res.json()['access_token']}"}

    # Owner cannot assign a second Owner role via staff provisioning (validation error 422)
    second_owner_attempt = await client.post(
        f"/api/v1/pharmacies/{pharm_id}/members",
        json={
            "full_name": "Second Owner",
            "email": "coowner@careplus.com",
            "password": "CoOwnerPassword123!",
            "role": "Owner",
        },
        headers=owner_headers,
    )
    assert second_owner_attempt.status_code == 422

    # Removed Viewer role must be rejected (422)
    viewer_attempt = await client.post(
        f"/api/v1/pharmacies/{pharm_id}/members",
        json={
            "full_name": "Victor Viewer",
            "email": "viewer@careplus.com",
            "password": "ViewerPassword123!",
            "role": "Viewer",
        },
        headers=owner_headers,
    )
    assert viewer_attempt.status_code == 422

    # Owner registers a Technician directly inside CarePlus Pharmacy
    add_tech_res = await client.post(
        f"/api/v1/pharmacies/{pharm_id}/members",
        json={
            "full_name": "Tina Technician",
            "email": "tech@careplus.com",
            "password": "TechPassword123!",
            "role": "Technician",
        },
        headers=owner_headers,
    )
    assert add_tech_res.status_code == 201
    assert add_tech_res.json()["pharmacy_id"] == pharm_id

    # Technician logs in and receives token bound strictly to CarePlus Pharmacy
    tech_login = await client.post("/api/v1/auth/login", json={
        "email": "tech@careplus.com",
        "password": "TechPassword123!",
    })
    assert tech_login.status_code == 200
    assert tech_login.json()["pharmacy_id"] == pharm_id
    tech_headers = {"Authorization": f"Bearer {tech_login.json()['access_token']}"}

    # REQ-02: Technician can view their own pharmacy
    tech_view = await client.get(f"/api/v1/pharmacies/{pharm_id}", headers=tech_headers)
    assert tech_view.status_code == 200
    assert tech_view.json()["role"] == "Technician"

    # REQ-02: Technician CANNOT add members (requires Owner or Manager) -> returns 403 Forbidden
    tech_add_attempt = await client.post(
        f"/api/v1/pharmacies/{pharm_id}/members",
        json={
            "full_name": "Paul Pharmacist",
            "email": "pharm@careplus.com",
            "password": "PharmPassword123!",
            "role": "Pharmacist",
        },
        headers=tech_headers,
    )
    assert tech_add_attempt.status_code == 403, "Technician must not have permission to add members"

    # Owner deactivates Technician (soft-delete) -> Technician loses access immediately
    tech_member_id = add_tech_res.json()["id"]
    deact_res = await client.delete(
        f"/api/v1/pharmacies/{pharm_id}/members/{tech_member_id}",
        headers=owner_headers,
    )
    assert deact_res.status_code == 200
    assert deact_res.json()["success"] is True

    revoked_view = await client.get(f"/api/v1/pharmacies/{pharm_id}", headers=tech_headers)
    assert revoked_view.status_code == 401
