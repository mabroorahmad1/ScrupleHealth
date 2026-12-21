from datetime import datetime, timezone
import logging
from bson import ObjectId
from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from pymongo.errors import DuplicateKeyError, PyMongoError
from app.core.currencies import currency_for_country
from app.core.security import (
    create_access_token,
    hash_password,
    needs_password_rehash,
    verify_password,
)
from app.features.auth.schemas import (
    ChangePasswordRequest,
    MessageResponse,
    PharmacyRegisterRequest,
    TokenResponse,
    UserLoginRequest,
    UserResponse,
)

logger = logging.getLogger("scruple_health.auth")

class AuthService:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db

    async def register_pharmacy(self, payload: PharmacyRegisterRequest) -> TokenResponse:
        """
        Atomically register a new Pharmacy (Organization) and its single Owner account.
        All foreign keys are stored as BSON ObjectIds in MongoDB.
        """
        normalized_email = payload.email.lower().strip()
        normalized_license = payload.license_number.strip()

        existing_user = await self.db.users.find_one({"email": normalized_email, "is_deleted": False})
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists",
            )

        existing_pharmacy = await self.db.pharmacies.find_one({
            "license_number": normalized_license,
            "is_deleted": False,
        })
        if existing_pharmacy:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A pharmacy with this license number is already registered",
            )

        now = datetime.now(timezone.utc)
        normalized_country = payload.country.strip()
        pharmacy_doc = {
            "name": payload.pharmacy_name.strip(),
            "license_number": normalized_license,
            "country": normalized_country,
            "currency": currency_for_country(normalized_country),
            "address": payload.address.strip(),
            "phone": payload.phone.strip() if payload.phone else None,
            "is_deleted": False,
            "deleted_at": None,
            "created_at": now,
            "updated_at": now,
        }
        try:
            pharm_result = await self.db.pharmacies.insert_one(pharmacy_doc)
        except DuplicateKeyError:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A pharmacy with this license number is already registered",
            )
        pharmacy_obj_id: ObjectId = pharm_result.inserted_id

        user_obj_id: ObjectId | None = None
        try:
            user_doc = {
                "pharmacy_id": pharmacy_obj_id,
                "email": normalized_email,
                "hashed_password": hash_password(payload.password),
                "full_name": payload.full_name.strip(),
                "role": "Owner",
                "is_deleted": False,
                "deleted_at": None,
                "created_at": now,
                "updated_at": now,
            }
            user_result = await self.db.users.insert_one(user_doc)
            user_obj_id = user_result.inserted_id

            membership_doc = {
                "pharmacy_id": pharmacy_obj_id,
                "user_id": user_obj_id,
                "role": "Owner",
                "is_deleted": False,
                "deleted_at": None,
                "created_at": now,
                "updated_at": now,
            }
            await self.db.memberships.insert_one(membership_doc)
        except PyMongoError as exc:
            logger.error("Failed atomic pharmacy registration, soft-deleting partial records: %s", exc)
            rollback_at = datetime.now(timezone.utc)
            await self.db.pharmacies.update_one(
                {"_id": pharmacy_obj_id},
                {"$set": {"is_deleted": True, "deleted_at": rollback_at, "updated_at": rollback_at}},
            )
            if user_obj_id is not None:
                await self.db.users.update_one(
                    {"_id": user_obj_id},
                    {"$set": {"is_deleted": True, "deleted_at": rollback_at, "updated_at": rollback_at}},
                )
            if isinstance(exc, DuplicateKeyError):
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="An account with this email already exists",
                )
            raise

        pharmacy_id_str = str(pharmacy_obj_id)
        token = create_access_token(subject=str(user_obj_id))
        return TokenResponse(access_token=token, pharmacy_id=pharmacy_id_str)

    async def login_user(self, payload: UserLoginRequest) -> TokenResponse:
        normalized_email = payload.email.lower().strip()
        user = await self.db.users.find_one({"email": normalized_email, "is_deleted": False})
        if not user or not verify_password(payload.password, user["hashed_password"]):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password",
                headers={"WWW-Authenticate": "Bearer"},
            )

        if needs_password_rehash(user["hashed_password"]):
            await self.db.users.update_one(
                {"_id": user["_id"], "is_deleted": False},
                {
                    "$set": {
                        "hashed_password": hash_password(payload.password),
                        "updated_at": datetime.now(timezone.utc),
                    }
                },
            )

        pharmacy_obj_id = user.get("pharmacy_id")
        if not pharmacy_obj_id:
            membership = await self.db.memberships.find_one({
                "user_id": user["_id"],
                "is_deleted": False,
            })
            pharmacy_obj_id = membership["pharmacy_id"] if membership else None

        if not pharmacy_obj_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account is not associated with an active pharmacy organization",
            )

        pharmacy_id_str = str(pharmacy_obj_id)
        token = create_access_token(subject=str(user["_id"]))
        return TokenResponse(access_token=token, pharmacy_id=pharmacy_id_str)

    async def get_user_profile(self, user: dict) -> UserResponse:
        pharmacy_obj_id = user.get("pharmacy_id")
        role = user.get("role")
        if not role and pharmacy_obj_id:
            membership = await self.db.memberships.find_one({
                "pharmacy_id": pharmacy_obj_id,
                "user_id": user["_id"],
                "is_deleted": False,
            })
            role = membership.get("role") if membership else None

        return UserResponse(
            id=str(user["_id"]),
            pharmacy_id=str(pharmacy_obj_id) if pharmacy_obj_id else "",
            email=user["email"],
            full_name=user["full_name"],
            role=role,
            created_at=user["created_at"],
        )

    async def change_password(self, user: dict, payload: ChangePasswordRequest) -> MessageResponse:
        if not verify_password(payload.current_password, user["hashed_password"]):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current password is incorrect",
            )

        now = datetime.now(timezone.utc)
        await self.db.users.update_one(
            {"_id": user["_id"], "is_deleted": False},
            {"$set": {"hashed_password": hash_password(payload.new_password), "updated_at": now}},
        )
        return MessageResponse(detail="Password updated")
