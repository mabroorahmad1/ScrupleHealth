from datetime import datetime, timedelta, timezone
from uuid import uuid4
from bson import ObjectId
from bson.errors import InvalidId
from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from pymongo.errors import DuplicateKeyError
from app.core.database import to_object_id
from app.features.inventory.schemas import MovementCreateRequest, MovementDaySummary, MovementResponse

def generate_movement_reference_id(now: datetime | None = None) -> str:
    ts_ms = int((now or datetime.now(timezone.utc)).timestamp() * 1000)
    return f"MOV-{ts_ms}-{uuid4().hex[:6].upper()}"


def _to_movement_response(doc: dict) -> MovementResponse:
    return MovementResponse(
        id=str(doc["_id"]),
        pharmacy_id=str(doc["pharmacy_id"]),
        product_id=str(doc["product_id"]),
        product_name=doc["product_name"],
        type=doc["type"],
        quantity_delta=doc["quantity_delta"],
        quantity_after=doc["quantity_after"],
        reason=doc["reason"],
        reference_id=doc.get("reference_id"),
        created_by_user_id=str(doc["created_by_user_id"]),
        created_at=doc["created_at"],
    )

class InventoryService:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db

    async def record_movement(
        self,
        pharmacy_id: str,
        user_id: str,
        payload: MovementCreateRequest,
        idempotency_key: str | None = None,
    ) -> MovementResponse:
        pharmacy_obj_id = to_object_id(pharmacy_id)
        user_obj_id = to_object_id(user_id)

        if idempotency_key:
            clean_key = idempotency_key.strip()
            cached_record = await self.db.idempotency_keys.find_one({
                "pharmacy_id": pharmacy_obj_id,
                "key": clean_key,
                "is_deleted": False,
            })
            if cached_record and "response" in cached_record:
                return MovementResponse(**cached_record["response"])

        try:
            p_obj_id = ObjectId(payload.product_id)
        except (InvalidId, TypeError):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

        product = await self.db.products.find_one({
            "_id": p_obj_id,
            "pharmacy_id": pharmacy_obj_id,
            "is_deleted": False,
        })
        if not product:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

        if payload.type in ("receipt", "return"):
            delta = payload.quantity
        elif payload.type in ("issue", "dispense"):
            delta = -payload.quantity
        elif payload.type == "adjustment":
            delta = payload.quantity if payload.direction == "increase" else -payload.quantity
        else:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unsupported movement type")

        now = datetime.now(timezone.utc)

        if delta < 0:
            abs_delta = abs(delta)
            updated_product = await self.db.products.find_one_and_update(
                {
                    "_id": p_obj_id,
                    "pharmacy_id": pharmacy_obj_id,
                    "is_deleted": False,
                    "quantity_on_hand": {"$gte": abs_delta},
                },
                {
                    "$inc": {"quantity_on_hand": delta},
                    "$set": {"updated_at": now},
                },
                return_document=True,
            )
            if not updated_product:
                current_qty = product.get("quantity_on_hand", 0)
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"Insufficient stock on hand for '{product['name']}'. Available: {current_qty}, Requested deduction: {abs_delta}",
                )
        else:
            updated_product = await self.db.products.find_one_and_update(
                {
                    "_id": p_obj_id,
                    "pharmacy_id": pharmacy_obj_id,
                    "is_deleted": False,
                },
                {
                    "$inc": {"quantity_on_hand": delta},
                    "$set": {"updated_at": now},
                },
                return_document=True,
            )

        # 2. Immutable Movement Ledger Record (all IDs stored as BSON ObjectIds)
        reference_id = (
            payload.reference_id.strip()
            if payload.reference_id and payload.reference_id.strip()
            else generate_movement_reference_id(now)
        )
        movement_doc = {
            "pharmacy_id": pharmacy_obj_id,
            "product_id": p_obj_id,
            "product_name": product["name"],
            "type": payload.type,
            "quantity_delta": delta,
            "quantity_after": updated_product["quantity_on_hand"],
            "reason": payload.reason.strip(),
            "reference_id": reference_id,
            "created_by_user_id": user_obj_id,
            "is_deleted": False,
            "deleted_at": None,
            "created_at": now,
        }
        res = await self.db.movements.insert_one(movement_doc)
        movement_doc["_id"] = res.inserted_id
        response_obj = _to_movement_response(movement_doc)

        if idempotency_key:
            clean_key = idempotency_key.strip()
            try:
                await self.db.idempotency_keys.insert_one({
                    "pharmacy_id": pharmacy_obj_id,
                    "key": clean_key,
                    "response": response_obj.model_dump(mode="json"),
                    "is_deleted": False,
                    "deleted_at": None,
                    "created_at": now,
                })
            except DuplicateKeyError:
                cached = await self.db.idempotency_keys.find_one({
                    "pharmacy_id": pharmacy_obj_id,
                    "key": clean_key,
                    "is_deleted": False,
                })
                if cached and "response" in cached:
                    return MovementResponse(**cached["response"])

        return response_obj

    async def list_movements(
        self,
        pharmacy_id: str,
        product_id: str | None = None,
        skip: int = 0,
        limit: int = 50,
    ) -> list[MovementResponse]:
        filter_dict: dict = {"pharmacy_id": to_object_id(pharmacy_id), "is_deleted": False}
        if product_id:
            try:
                filter_dict["product_id"] = ObjectId(product_id)
            except (InvalidId, TypeError):
                return []

        cursor = self.db.movements.find(filter_dict).skip(skip).limit(limit).sort("created_at", -1)
        movements = await cursor.to_list(length=limit)
        return [_to_movement_response(m) for m in movements]

    async def summarize_movements(self, pharmacy_id: str, days: int = 7) -> list[MovementDaySummary]:
        now = datetime.now(timezone.utc)
        start_day = (now - timedelta(days=days - 1)).replace(hour=0, minute=0, second=0, microsecond=0)

        buckets: dict[str, MovementDaySummary] = {}
        for offset in range(days - 1, -1, -1):
            day_str = (now - timedelta(days=offset)).strftime("%Y-%m-%d")
            buckets[day_str] = MovementDaySummary(date=day_str, inbound=0, outbound=0)

        cursor = self.db.movements.find({
            "pharmacy_id": to_object_id(pharmacy_id),
            "is_deleted": False,
            "created_at": {"$gte": start_day},
        })
        async for doc in cursor:
            created_at: datetime = doc["created_at"]
            day_str = created_at.strftime("%Y-%m-%d")
            bucket = buckets.get(day_str)
            if not bucket:
                continue
            delta = int(doc.get("quantity_delta", 0))
            if delta >= 0:
                bucket.inbound += delta
            else:
                bucket.outbound += abs(delta)

        return list(buckets.values())
