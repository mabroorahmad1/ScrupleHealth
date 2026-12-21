from datetime import datetime, timezone
import logging
from bson import ObjectId
from bson.errors import InvalidId
from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from pymongo.errors import DuplicateKeyError, PyMongoError
from app.core.database import to_object_id
from app.core.security import hash_password
from app.features.pharmacies.schemas import (
    MemberAddRequest,
    MemberResponse,
    PharmacyResponse,
    PharmacyUpdateRequest,
)

logger = logging.getLogger("scruple_health.pharmacies")

class PharmacyService:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db

    async def list_user_pharmacies(self, user: dict) -> list[PharmacyResponse]:
        """Return only the single organization bound to this user."""
        user_obj_id = to_object_id(user["_id"])
        bound_pharmacy_id = user.get("pharmacy_id")
        if not bound_pharmacy_id:
            return []
        pharmacy_obj_id = to_object_id(bound_pharmacy_id)

        memberships_cursor = self.db.memberships.find({
            "user_id": user_obj_id,
            "pharmacy_id": pharmacy_obj_id,
            "is_deleted": False,
        })
        memberships = await memberships_cursor.to_list(length=1)
        if not memberships:
            return []

        membership = memberships[0]
        pharmacy = await self.db.pharmacies.find_one({
            "_id": to_object_id(membership["pharmacy_id"]),
            "is_deleted": False,
        })
        if not pharmacy:
            return []

        return [
            PharmacyResponse(
                id=str(pharmacy["_id"]),
                name=pharmacy["name"],
                license_number=pharmacy["license_number"],
                country=pharmacy.get("country"),
                currency=pharmacy.get("currency", "USD"),
                address=pharmacy.get("address"),
                phone=pharmacy.get("phone"),
                role=membership["role"],
                created_at=pharmacy["created_at"],
            )
        ]

    async def update_pharmacy(
        self,
        pharmacy_id: str,
        role: str,
        payload: PharmacyUpdateRequest,
    ) -> PharmacyResponse:
        pharmacy_obj_id = to_object_id(pharmacy_id)
        update_fields: dict = {}
        if payload.address is not None:
            update_fields["address"] = payload.address.strip()
        if "phone" in payload.model_fields_set:
            clean_phone = payload.phone.strip() if payload.phone else ""
            update_fields["phone"] = clean_phone or None

        if update_fields:
            update_fields["updated_at"] = datetime.now(timezone.utc)
            updated = await self.db.pharmacies.find_one_and_update(
                {"_id": pharmacy_obj_id, "is_deleted": False},
                {"$set": update_fields},
                return_document=True,
            )
        else:
            updated = await self.db.pharmacies.find_one(
                {"_id": pharmacy_obj_id, "is_deleted": False}
            )

        if not updated:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pharmacy not found")

        return PharmacyResponse(
            id=str(updated["_id"]),
            name=updated["name"],
            license_number=updated["license_number"],
            country=updated.get("country"),
            currency=updated.get("currency", "USD"),
            address=updated.get("address"),
            phone=updated.get("phone"),
            role=role,
            created_at=updated["created_at"],
        )

    async def add_member(self, pharmacy_id: str, payload: MemberAddRequest) -> MemberResponse:
        """
        Register a new staff member scoped strictly to this pharmacy organization.
        All IDs are stored as BSON ObjectIds in MongoDB.
        """
        pharmacy_obj_id = to_object_id(pharmacy_id)
        normalized_email = payload.email.lower().strip()
        existing_user = await self.db.users.find_one({"email": normalized_email, "is_deleted": False})
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email is already registered",
            )

        now = datetime.now(timezone.utc)
        user_doc = {
            "pharmacy_id": pharmacy_obj_id,
            "email": normalized_email,
            "hashed_password": hash_password(payload.password),
            "full_name": payload.full_name.strip(),
            "role": payload.role,
            "is_deleted": False,
            "deleted_at": None,
            "created_at": now,
            "updated_at": now,
        }
        try:
            user_res = await self.db.users.insert_one(user_doc)
        except DuplicateKeyError:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email is already registered",
            )
        target_user_obj_id: ObjectId = user_res.inserted_id

        try:
            membership_doc = {
                "pharmacy_id": pharmacy_obj_id,
                "user_id": target_user_obj_id,
                "role": payload.role,
                "is_deleted": False,
                "deleted_at": None,
                "created_at": now,
                "updated_at": now,
            }
            res = await self.db.memberships.insert_one(membership_doc)
        except PyMongoError as exc:
            logger.error("Failed creating membership, soft-deleting user %s: %s", target_user_obj_id, exc)
            rollback_at = datetime.now(timezone.utc)
            await self.db.users.update_one(
                {"_id": target_user_obj_id},
                {"$set": {"is_deleted": True, "deleted_at": rollback_at, "updated_at": rollback_at}},
            )
            raise

        return MemberResponse(
            id=str(res.inserted_id),
            user_id=str(target_user_obj_id),
            pharmacy_id=str(pharmacy_obj_id),
            email=user_doc["email"],
            full_name=user_doc["full_name"],
            role=payload.role,
            created_at=membership_doc["created_at"],
        )

    async def list_members(self, pharmacy_id: str) -> list[MemberResponse]:
        pharmacy_obj_id = to_object_id(pharmacy_id)
        cursor = self.db.memberships.find({"pharmacy_id": pharmacy_obj_id, "is_deleted": False})
        memberships = await cursor.to_list(length=100)
        if not memberships:
            return []

        user_ids = [to_object_id(m["user_id"]) for m in memberships]
        users_cursor = self.db.users.find({
            "_id": {"$in": user_ids},
            "pharmacy_id": pharmacy_obj_id,
            "is_deleted": False,
        })
        users = await users_cursor.to_list(length=100)
        user_map = {u["_id"]: u for u in users}

        results = []
        for m in memberships:
            user_obj_id = to_object_id(m["user_id"])
            user_doc = user_map.get(user_obj_id)
            if user_doc:
                results.append(
                    MemberResponse(
                        id=str(m["_id"]),
                        user_id=str(user_obj_id),
                        pharmacy_id=str(m["pharmacy_id"]),
                        email=user_doc["email"],
                        full_name=user_doc["full_name"],
                        role=m["role"],
                        created_at=m["created_at"],
                    )
                )
        return results

    async def deactivate_member(self, pharmacy_id: str, member_id: str, acting_user_id: ObjectId) -> dict:
        """Soft-delete a staff membership and its bound user account (never allows removing an Owner or self)."""
        pharmacy_obj_id = to_object_id(pharmacy_id)
        try:
            membership_obj_id = ObjectId(member_id)
        except (InvalidId, TypeError):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Member not found")

        membership = await self.db.memberships.find_one({
            "_id": membership_obj_id,
            "pharmacy_id": pharmacy_obj_id,
            "is_deleted": False,
        })
        if not membership:
            already_deactivated = await self.db.memberships.find_one({
                "_id": membership_obj_id,
                "pharmacy_id": pharmacy_obj_id,
                "is_deleted": True,
            })
            if already_deactivated:
                deactivated_at = already_deactivated.get("deleted_at") or datetime.now(timezone.utc)
                return {"success": True, "id": member_id, "deactivated_at": deactivated_at.isoformat()}
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Member not found")

        if membership.get("role") == "Owner":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Cannot deactivate the pharmacy owner",
            )

        target_user_obj_id = to_object_id(membership["user_id"])
        if target_user_obj_id == acting_user_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot deactivate your own account",
            )

        now = datetime.now(timezone.utc)
        await self.db.memberships.update_one(
            {"_id": membership_obj_id, "pharmacy_id": pharmacy_obj_id},
            {"$set": {"is_deleted": True, "deleted_at": now, "updated_at": now}},
        )
        await self.db.users.update_one(
            {"_id": target_user_obj_id, "pharmacy_id": pharmacy_obj_id},
            {"$set": {"is_deleted": True, "deleted_at": now, "updated_at": now}},
        )
        return {"success": True, "id": member_id, "deactivated_at": now.isoformat()}
