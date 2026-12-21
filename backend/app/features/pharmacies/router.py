from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.database import get_database
from app.core.tenant import TenantContext, get_current_user, get_tenant_context, require_roles
from app.features.pharmacies.schemas import (
    MemberAddRequest,
    MemberResponse,
    PharmacyResponse,
    PharmacyUpdateRequest,
)
from app.features.pharmacies.service import PharmacyService

router = APIRouter(prefix="/pharmacies", tags=["Pharmacies & Tenancy"])

def get_pharmacy_service(db: Annotated[AsyncIOMotorDatabase, Depends(get_database)]) -> PharmacyService:
    return PharmacyService(db)

@router.post("", status_code=status.HTTP_403_FORBIDDEN)
async def create_pharmacy_disabled(
    _current_user: Annotated[dict, Depends(get_current_user)],
):
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Each owner can register only one pharmacy via organization registration",
    )

@router.get("", response_model=list[PharmacyResponse])
async def list_my_pharmacies(
    current_user: Annotated[dict, Depends(get_current_user)],
    service: Annotated[PharmacyService, Depends(get_pharmacy_service)],
):
    return await service.list_user_pharmacies(current_user)

@router.get("/{pharmacy_id}", response_model=PharmacyResponse)
async def get_pharmacy(
    context: Annotated[TenantContext, Depends(get_tenant_context)],
):
    p = context.pharmacy
    return PharmacyResponse(
        id=context.pharmacy_id,
        name=p["name"],
        license_number=p["license_number"],
        country=p.get("country"),
        currency=p.get("currency", "USD"),
        address=p.get("address"),
        phone=p.get("phone"),
        role=context.role,
        created_at=p["created_at"],
    )

@router.patch(
    "/{pharmacy_id}",
    response_model=PharmacyResponse,
    dependencies=[Depends(require_roles(["Owner", "Manager"]))],
)
async def update_pharmacy(
    pharmacy_id: str,
    payload: PharmacyUpdateRequest,
    context: Annotated[TenantContext, Depends(get_tenant_context)],
    service: Annotated[PharmacyService, Depends(get_pharmacy_service)],
):
    return await service.update_pharmacy(pharmacy_id, context.role, payload)

@router.post(
    "/{pharmacy_id}/members",
    response_model=MemberResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(["Owner", "Manager"]))],
)
async def add_pharmacy_member(
    pharmacy_id: str,
    payload: MemberAddRequest,
    context: Annotated[TenantContext, Depends(get_tenant_context)],
    service: Annotated[PharmacyService, Depends(get_pharmacy_service)],
):
    return await service.add_member(pharmacy_id, payload)

@router.get("/{pharmacy_id}/members", response_model=list[MemberResponse])
async def list_pharmacy_members(
    pharmacy_id: str,
    context: Annotated[TenantContext, Depends(get_tenant_context)],
    service: Annotated[PharmacyService, Depends(get_pharmacy_service)],
):
    return await service.list_members(pharmacy_id)

@router.delete(
    "/{pharmacy_id}/members/{member_id}",
    dependencies=[Depends(require_roles(["Owner", "Manager"]))],
)
async def deactivate_pharmacy_member(
    pharmacy_id: str,
    member_id: str,
    context: Annotated[TenantContext, Depends(get_tenant_context)],
    service: Annotated[PharmacyService, Depends(get_pharmacy_service)],
):
    """Soft-delete a staff member and deactivate their organization-scoped login."""
    return await service.deactivate_member(pharmacy_id, member_id, context.user["_id"])
