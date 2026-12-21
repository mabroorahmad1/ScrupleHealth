from datetime import datetime, timezone
from decimal import Decimal
import re
from bson import ObjectId
from bson.decimal128 import Decimal128
from bson.errors import InvalidId
from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from pymongo.errors import DuplicateKeyError
from app.core.database import to_object_id
from app.features.inventory import generate_movement_reference_id
from app.features.products.schemas import ProductCreateRequest, ProductResponse, ProductUpdateRequest

def _to_decimal128(value: Decimal) -> Decimal128:
    return Decimal128(str(value.quantize(Decimal("0.01"))))

def _from_stored_money(value: object) -> Decimal:
    if isinstance(value, Decimal128):
        return value.to_decimal()
    if isinstance(value, Decimal):
        return value
    return Decimal(str(value))

def _to_product_response(doc: dict) -> ProductResponse:
    return ProductResponse(
        id=str(doc["_id"]),
        pharmacy_id=str(doc["pharmacy_id"]),
        name=doc["name"],
        sku=doc["sku"],
        barcode=doc["barcode"],
        category=doc["category"],
        dosage_form=doc.get("dosage_form"),
        strength=doc.get("strength"),
        unit_price=_from_stored_money(doc["unit_price"]),
        quantity_on_hand=doc.get("quantity_on_hand", 0),
        reorder_threshold=doc["reorder_threshold"],
        is_deleted=doc.get("is_deleted", False),
        created_at=doc["created_at"],
        updated_at=doc["updated_at"],
    )

class ProductService:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db

    async def create_product(
        self,
        pharmacy_id: str,
        payload: ProductCreateRequest,
        user_id: str | None = None,
    ) -> ProductResponse:
        pharmacy_obj_id = to_object_id(pharmacy_id)
        sku = payload.sku.strip()
        barcode = payload.barcode.strip()

        existing_sku = await self.db.products.find_one({
            "pharmacy_id": pharmacy_obj_id,
            "sku": sku,
            "is_deleted": False,
        })
        if existing_sku:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Product with SKU '{sku}' already exists in this pharmacy",
            )

        existing_barcode = await self.db.products.find_one({
            "pharmacy_id": pharmacy_obj_id,
            "barcode": barcode,
            "is_deleted": False,
        })
        if existing_barcode:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Product with Barcode '{barcode}' already exists in this pharmacy",
            )

        now = datetime.now(timezone.utc)
        doc = {
            "pharmacy_id": pharmacy_obj_id,
            "name": payload.name.strip(),
            "sku": sku,
            "barcode": barcode,
            "category": payload.category.strip(),
            "dosage_form": payload.dosage_form.strip() if payload.dosage_form else None,
            "strength": payload.strength.strip() if payload.strength else None,
            "unit_price": _to_decimal128(payload.unit_price),
            "quantity_on_hand": payload.initial_quantity,
            "reorder_threshold": payload.reorder_threshold,
            "is_deleted": False,
            "deleted_at": None,
            "created_at": now,
            "updated_at": now,
        }
        try:
            res = await self.db.products.insert_one(doc)
        except DuplicateKeyError:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Product with this SKU or barcode already exists in this pharmacy",
            )
        doc["_id"] = res.inserted_id

        if payload.initial_quantity > 0:
            actor_obj_id = to_object_id(user_id) if user_id else pharmacy_obj_id
            await self.db.movements.insert_one({
                "pharmacy_id": pharmacy_obj_id,
                "product_id": res.inserted_id,
                "product_name": doc["name"],
                "type": "receipt",
                "quantity_delta": payload.initial_quantity,
                "quantity_after": payload.initial_quantity,
                "reason": "Initial inventory stock",
                "reference_id": generate_movement_reference_id(now),
                "created_by_user_id": actor_obj_id,
                "is_deleted": False,
                "deleted_at": None,
                "created_at": now,
            })

        return _to_product_response(doc)

    async def list_products(
        self,
        pharmacy_id: str,
        query: str | None = None,
        category: str | None = None,
        skip: int = 0,
        limit: int = 50,
    ) -> list[ProductResponse]:
        filter_dict: dict = {"pharmacy_id": to_object_id(pharmacy_id), "is_deleted": False}
        if query:
            escaped_query = re.escape(query.strip())
            filter_dict["$or"] = [
                {"name": {"$regex": escaped_query, "$options": "i"}},
                {"sku": {"$regex": escaped_query, "$options": "i"}},
                {"barcode": {"$regex": escaped_query, "$options": "i"}},
            ]
        if category:
            filter_dict["category"] = category

        cursor = self.db.products.find(filter_dict).skip(skip).limit(limit).sort("created_at", -1)
        products = await cursor.to_list(length=limit)
        return [_to_product_response(p) for p in products]

    async def get_product_by_id(self, pharmacy_id: str, product_id: str) -> ProductResponse:
        try:
            p_obj_id = ObjectId(product_id)
        except (InvalidId, TypeError):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

        doc = await self.db.products.find_one({
            "_id": p_obj_id,
            "pharmacy_id": to_object_id(pharmacy_id),
            "is_deleted": False,
        })
        if not doc:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

        return _to_product_response(doc)

    async def get_product_by_barcode(self, pharmacy_id: str, barcode: str) -> ProductResponse:
        doc = await self.db.products.find_one({
            "pharmacy_id": to_object_id(pharmacy_id),
            "barcode": barcode.strip(),
            "is_deleted": False,
        })
        if not doc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Product with barcode '{barcode}' not found",
            )
        return _to_product_response(doc)

    async def update_product(
        self,
        pharmacy_id: str,
        product_id: str,
        payload: ProductUpdateRequest,
    ) -> ProductResponse:
        try:
            p_obj_id = ObjectId(product_id)
        except (InvalidId, TypeError):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

        update_data = {k: v for k, v in payload.model_dump().items() if v is not None}
        if not update_data:
            return await self.get_product_by_id(pharmacy_id, product_id)

        if "unit_price" in update_data:
            update_data["unit_price"] = _to_decimal128(update_data["unit_price"])
        update_data["updated_at"] = datetime.now(timezone.utc)
        result = await self.db.products.find_one_and_update(
            {"_id": p_obj_id, "pharmacy_id": to_object_id(pharmacy_id), "is_deleted": False},
            {"$set": update_data},
            return_document=True,
        )
        if not result:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

        return _to_product_response(result)

    async def soft_delete_product(self, pharmacy_id: str, product_id: str) -> dict:
        try:
            p_obj_id = ObjectId(product_id)
        except (InvalidId, TypeError):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

        now = datetime.now(timezone.utc)
        pharmacy_obj_id = to_object_id(pharmacy_id)
        result = await self.db.products.find_one_and_update(
            {"_id": p_obj_id, "pharmacy_id": pharmacy_obj_id, "is_deleted": False},
            {"$set": {"is_deleted": True, "deleted_at": now, "updated_at": now}},
        )
        if not result:
            already_archived = await self.db.products.find_one(
                {"_id": p_obj_id, "pharmacy_id": pharmacy_obj_id, "is_deleted": True}
            )
            if already_archived:
                archived_at = already_archived.get("deleted_at") or now
                return {"success": True, "id": product_id, "archived_at": archived_at.isoformat()}
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
        return {"success": True, "id": product_id, "archived_at": now.isoformat()}
