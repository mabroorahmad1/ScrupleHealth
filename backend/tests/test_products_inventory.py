import pytest
import pytest_asyncio

@pytest_asyncio.fixture
async def setup_pharmacy(client):
    # Register pharmacy organization + Owner atomically
    reg_res = await client.post("/api/v1/auth/register-pharmacy", json={
        "pharmacy_name": "Metro Health Pharmacy",
        "license_number": "LIC-METRO-999",
        "country": "United States",
        "address": "999 Metro Road",
        "full_name": "Metro Owner",
        "email": "owner@metrohealth.com",
        "password": "SecurePassword123!",
    })
    assert reg_res.status_code == 201
    pharm_id = reg_res.json()["pharmacy_id"]
    headers = {"Authorization": f"Bearer {reg_res.json()['access_token']}"}

    # Owner provisions Technician directly inside Metro Health Pharmacy
    add_tech = await client.post(f"/api/v1/pharmacies/{pharm_id}/members", json={
        "full_name": "Metro Tech",
        "email": "tech@metrohealth.com",
        "password": "TechPassword123!",
        "role": "Technician",
    }, headers=headers)
    assert add_tech.status_code == 201

    tech_token = (await client.post("/api/v1/auth/login", json={
        "email": "tech@metrohealth.com",
        "password": "TechPassword123!",
    })).json()["access_token"]
    tech_headers = {"Authorization": f"Bearer {tech_token}"}

    return {
        "pharmacy_id": pharm_id,
        "owner_headers": headers,
        "tech_headers": tech_headers,
    }

@pytest.mark.asyncio
async def test_product_crud_and_uniqueness(client, setup_pharmacy):
    ctx = setup_pharmacy
    pid = ctx["pharmacy_id"]
    headers = ctx["owner_headers"]

    # 1. Create Product
    product_payload = {
        "name": "Amoxicillin 500mg",
        "sku": "AMOX-500-CAP",
        "barcode": "012345678901",
        "category": "Antibiotics",
        "dosage_form": "Capsule",
        "strength": "500mg",
        "unit_price": 12.35,
        "reorder_threshold": 20,
    }
    create_res = await client.post(f"/api/v1/pharmacies/{pid}/products", json=product_payload, headers=headers)
    assert create_res.status_code == 201
    p_data = create_res.json()
    assert p_data["sku"] == "AMOX-500-CAP"
    assert p_data["unit_price"] == 12.35
    assert p_data["quantity_on_hand"] == 0
    product_id = p_data["id"]

    # 2. Duplicate SKU rejected (409 Conflict)
    dup_sku = await client.post(f"/api/v1/pharmacies/{pid}/products", json={
        **product_payload,
        "barcode": "999999999999",
    }, headers=headers)
    assert dup_sku.status_code == 409

    # 3. Duplicate Barcode rejected (409 Conflict)
    dup_barcode = await client.post(f"/api/v1/pharmacies/{pid}/products", json={
        **product_payload,
        "sku": "AMOX-DIFF-SKU",
    }, headers=headers)
    assert dup_barcode.status_code == 409

    # 4. Rapid Mobile Barcode Lookup (<1.5s resolution)
    barcode_lookup = await client.get(f"/api/v1/pharmacies/{pid}/products/barcode/012345678901", headers=headers)
    assert barcode_lookup.status_code == 200
    assert barcode_lookup.json()["id"] == product_id

    # 5. Soft Delete / Archive (idempotent on second delete per CodingRules §6.2)
    del_res = await client.delete(f"/api/v1/pharmacies/{pid}/products/{product_id}", headers=headers)
    assert del_res.status_code == 200
    del_again = await client.delete(f"/api/v1/pharmacies/{pid}/products/{product_id}", headers=headers)
    assert del_again.status_code == 200

    # Archived product returns 404
    get_res = await client.get(f"/api/v1/pharmacies/{pid}/products/{product_id}", headers=headers)
    assert get_res.status_code == 404

    # Regex special characters in search query are safely escaped
    regex_search = await client.get(f"/api/v1/pharmacies/{pid}/products?q=Amox(500[", headers=headers)
    assert regex_search.status_code == 200

@pytest.mark.asyncio
async def test_stock_concurrency_and_idempotency(client, test_db, setup_pharmacy):
    ctx = setup_pharmacy
    pid = ctx["pharmacy_id"]
    owner_headers = ctx["owner_headers"]
    tech_headers = ctx["tech_headers"]

    # Create Product
    p_res = await client.post(f"/api/v1/pharmacies/{pid}/products", json={
        "name": "Paracetamol 500mg",
        "sku": "PARA-500-TAB",
        "barcode": "501234567890",
        "unit_price": 5.0,
        "reorder_threshold": 10,
    }, headers=owner_headers)
    product_id = p_res.json()["id"]

    # 1. Stock Receipt (+100 units)
    receipt_res = await client.post(f"/api/v1/pharmacies/{pid}/inventory/movements", json={
        "product_id": product_id,
        "type": "receipt",
        "quantity": 100,
        "reason": "Supplier delivery PO-1001",
    }, headers=owner_headers)
    assert receipt_res.status_code == 201
    assert receipt_res.json()["quantity_after"] == 100

    # 2. Stock Issue (-30 units)
    issue_res = await client.post(f"/api/v1/pharmacies/{pid}/inventory/movements", json={
        "product_id": product_id,
        "type": "issue",
        "quantity": 30,
        "reason": "Transfer to clinic branch",
    }, headers=owner_headers)
    assert issue_res.status_code == 201
    assert issue_res.json()["quantity_after"] == 70

    # 3. Concurrency / Integrity Protection: Prevent Negative Stock!
    insufficient_res = await client.post(f"/api/v1/pharmacies/{pid}/inventory/movements", json={
        "product_id": product_id,
        "type": "issue",
        "quantity": 80,
        "reason": "Excessive deduction",
    }, headers=owner_headers)
    assert insufficient_res.status_code == 409
    assert "Insufficient stock" in insufficient_res.json()["detail"]

    # Verify stock remained strictly at 70
    p_check = await client.get(f"/api/v1/pharmacies/{pid}/products/{product_id}", headers=owner_headers)
    assert p_check.json()["quantity_on_hand"] == 70

    # 4. Idempotency Check with Idempotency-Key Header
    idemp_key = "scan-batch-uuid-778899"
    idemp_headers = {**owner_headers, "Idempotency-Key": idemp_key}

    first_call = await client.post(f"/api/v1/pharmacies/{pid}/inventory/movements", json={
        "product_id": product_id,
        "type": "receipt",
        "quantity": 25,
        "reason": "Stock reconciliation count",
    }, headers=idemp_headers)
    assert first_call.status_code == 201
    assert first_call.json()["quantity_after"] == 95

    retry_call = await client.post(f"/api/v1/pharmacies/{pid}/inventory/movements", json={
        "product_id": product_id,
        "type": "receipt",
        "quantity": 25,
        "reason": "Stock reconciliation count",
    }, headers=idemp_headers)
    assert retry_call.status_code == 201
    assert retry_call.json()["quantity_after"] == 95

    p_verify = await client.get(f"/api/v1/pharmacies/{pid}/products/{product_id}", headers=owner_headers)
    assert p_verify.json()["quantity_on_hand"] == 95

    # 5. Role Enforcement: Technician cannot perform stock adjustment ('stock:correct' required)
    tech_adj = await client.post(f"/api/v1/pharmacies/{pid}/inventory/movements", json={
        "product_id": product_id,
        "type": "adjustment",
        "direction": "decrease",
        "quantity": 5,
        "reason": "Damaged box discarded",
    }, headers=tech_headers)
    assert tech_adj.status_code == 403, "Technician must not have permission to execute adjustments"

    # 5b. Adjustment without explicit direction is rejected (422)
    missing_dir_adj = await client.post(f"/api/v1/pharmacies/{pid}/inventory/movements", json={
        "product_id": product_id,
        "type": "adjustment",
        "quantity": 5,
        "reason": "Missing direction should fail",
    }, headers=owner_headers)
    assert missing_dir_adj.status_code == 422

    # 6. 7-day movement summary endpoint returns exact inbound/outbound totals
    summary_res = await client.get(
        f"/api/v1/pharmacies/{pid}/inventory/movements/summary?days=7",
        headers=owner_headers,
    )
    assert summary_res.status_code == 200
    summary = summary_res.json()
    assert len(summary) == 7
    assert sum(day["inbound"] for day in summary) == 125
    assert sum(day["outbound"] for day in summary) == 30

    # 7. Append-only collections still carry soft-delete metadata (CodingRules §6.2)
    stored_movement = await test_db.movements.find_one({"reason": "Stock reconciliation count"})
    assert stored_movement is not None
    assert stored_movement["is_deleted"] is False
    assert stored_movement["deleted_at"] is None

    stored_idemp = await test_db.idempotency_keys.find_one({"key": idemp_key})
    assert stored_idemp is not None
    assert stored_idemp["is_deleted"] is False
    assert stored_idemp["deleted_at"] is None

    # 8. Unknown fields on product/movement payloads are rejected (extra='forbid')
    extra_product_res = await client.post(
        f"/api/v1/pharmacies/{pid}/products",
        json={
            "name": "Extra Test",
            "sku": "EXTRA-1",
            "barcode": "9988776655",
            "unit_price": 1.50,
            "bogus": "nope",
        },
        headers=owner_headers,
    )
    assert extra_product_res.status_code == 422


@pytest.mark.asyncio
async def test_initial_stock_quantity_and_auto_reference_id(client, setup_pharmacy):
    ctx = setup_pharmacy
    pid = ctx["pharmacy_id"]
    owner_headers = ctx["owner_headers"]

    # 1. Creating product with initial_quantity > 0 seeds quantity_on_hand and an initial receipt movement
    res_with_stock = await client.post(
        f"/api/v1/pharmacies/{pid}/products",
        json={
            "name": "Cough Syrup 50ml",
            "sku": "SYRUP-50ML",
            "barcode": "770011223344",
            "category": "Respiratory",
            "dosage_form": "Syrup",
            "strength": "50ml",
            "unit_price": 8.50,
            "reorder_threshold": 5,
            "initial_quantity": 25,
        },
        headers=owner_headers,
    )
    assert res_with_stock.status_code == 201
    p_data = res_with_stock.json()
    assert p_data["quantity_on_hand"] == 25
    assert p_data["strength"] == "50ml"

    movements_res = await client.get(
        f"/api/v1/pharmacies/{pid}/inventory/movements?product_id={p_data['id']}",
        headers=owner_headers,
    )
    assert movements_res.status_code == 200
    movements = movements_res.json()
    assert len(movements) == 1
    assert movements[0]["type"] == "receipt"
    assert movements[0]["quantity_delta"] == 25
    assert movements[0]["quantity_after"] == 25
    assert movements[0]["reason"] == "Initial inventory stock"
    assert movements[0]["reference_id"].startswith("MOV-")

    # 2. Creating product with initial_quantity=0 creates no movement
    res_zero = await client.post(
        f"/api/v1/pharmacies/{pid}/products",
        json={
            "name": "Zinc Tablet",
            "sku": "ZINC-20MG",
            "barcode": "770011223345",
            "unit_price": 4.00,
            "reorder_threshold": 10,
            "initial_quantity": 0,
        },
        headers=owner_headers,
    )
    assert res_zero.status_code == 201
    assert res_zero.json()["quantity_on_hand"] == 0
    zero_movements = await client.get(
        f"/api/v1/pharmacies/{pid}/inventory/movements?product_id={res_zero.json()['id']}",
        headers=owner_headers,
    )
    assert zero_movements.status_code == 200
    assert zero_movements.json() == []

    # 3. Recording movements without reference_id auto-generates unique MOV-... reference IDs
    m1 = await client.post(
        f"/api/v1/pharmacies/{pid}/inventory/movements",
        json={
            "product_id": p_data["id"],
            "type": "issue",
            "quantity": 3,
            "reason": "Counter sale",
        },
        headers=owner_headers,
    )
    m2 = await client.post(
        f"/api/v1/pharmacies/{pid}/inventory/movements",
        json={
            "product_id": p_data["id"],
            "type": "issue",
            "quantity": 2,
            "reason": "Counter sale",
        },
        headers=owner_headers,
    )
    assert m1.status_code == 201 and m2.status_code == 201
    ref1 = m1.json()["reference_id"]
    ref2 = m2.json()["reference_id"]
    assert ref1.startswith("MOV-")
    assert ref2.startswith("MOV-")
    assert ref1 != ref2

    # 4. Negative initial_quantity rejected
    neg_res = await client.post(
        f"/api/v1/pharmacies/{pid}/products",
        json={
            "name": "Invalid Stock",
            "sku": "NEG-1",
            "barcode": "770011223346",
            "unit_price": 1.00,
            "initial_quantity": -5,
        },
        headers=owner_headers,
    )
    assert neg_res.status_code == 422
