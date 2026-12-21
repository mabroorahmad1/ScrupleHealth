from typing import Annotated
from bson import ObjectId
from bson.errors import InvalidId
from fastapi import Depends, HTTPException, Path, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.database import get_database
from app.core.security import decode_access_token

security_scheme = HTTPBearer(auto_error=False)


async def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(security_scheme)],
    db: Annotated[AsyncIOMotorDatabase, Depends(get_database)],
) -> dict:
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token required",
            headers={"WWW-Authenticate": "Bearer"},
        )

    payload = decode_access_token(credentials.credentials)
    if not payload or "sub" not in payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user_id = payload["sub"]
    try:
        obj_id = ObjectId(user_id)
    except (InvalidId, TypeError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Malformed user identification in token",
        )

    user = await db.users.find_one({"_id": obj_id, "is_deleted": False})
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or account deactivated",
        )

    return user


class TenantContext:
    def __init__(self, pharmacy: dict, membership: dict, user: dict):
        self.pharmacy = pharmacy
        self.membership = membership
        self.user = user
        self.pharmacy_obj_id: ObjectId = pharmacy["_id"]
        self.pharmacy_id = str(pharmacy["_id"])
        self.role = membership.get("role", "Technician")


async def get_tenant_context(
    pharmacy_id: Annotated[str, Path(title="The ID of the pharmacy")],
    current_user: Annotated[dict, Depends(get_current_user)],
    db: Annotated[AsyncIOMotorDatabase, Depends(get_database)],
) -> TenantContext:
    try:
        pharmacy_obj_id = ObjectId(pharmacy_id)
    except (InvalidId, TypeError):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pharmacy not found")

    user_pharmacy_id = current_user.get("pharmacy_id")
    if not user_pharmacy_id or str(user_pharmacy_id) != str(pharmacy_obj_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pharmacy not found")

    pharmacy = await db.pharmacies.find_one({"_id": pharmacy_obj_id, "is_deleted": False})
    if not pharmacy:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pharmacy not found")

    membership = await db.memberships.find_one({
        "pharmacy_id": pharmacy_obj_id,
        "user_id": current_user["_id"],
        "is_deleted": False,
    })
    if not membership:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pharmacy not found")

    return TenantContext(pharmacy=pharmacy, membership=membership, user=current_user)


def require_roles(allowed_roles: list[str]):
    async def role_checker(context: Annotated[TenantContext, Depends(get_tenant_context)]) -> TenantContext:
        if context.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Operation requires one of the following roles: {', '.join(allowed_roles)}",
            )
        return context
    return role_checker
