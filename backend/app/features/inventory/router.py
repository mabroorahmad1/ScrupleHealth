from typing import Annotated
from fastapi import APIRouter, Depends, Header, HTTPException, Query, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.database import get_database
from app.core.tenant import TenantContext, get_tenant_context, require_roles
from app.features.inventory.schemas import MovementCreateRequest, MovementDaySummary, MovementResponse
from app.features.inventory.service import InventoryService

router = APIRouter(prefix="/pharmacies/{pharmacy_id}/inventory", tags=["Stock Ledger & Concurrency"])

def get_inventory_service(db: Annotated[AsyncIOMotorDatabase, Depends(get_database)]) -> InventoryService:
    return InventoryService(db)

@router.post(
    "/movements",
    response_model=MovementResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(["Owner", "Manager", "Pharmacist", "Technician"]))],
)
async def record_stock_movement(
    pharmacy_id: str,
    payload: MovementCreateRequest,
    context: Annotated[TenantContext, Depends(get_tenant_context)],
    service: Annotated[InventoryService, Depends(get_inventory_service)],
    idempotency_key: Annotated[str | None, Header(alias="Idempotency-Key")] = None,
):
    # REQ-04: Adjustments require stock:correct permission (Owner, Manager only)
    if payload.type == "adjustment" and context.role not in ("Owner", "Manager"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Stock adjustments require 'stock:correct' permission (Owner or Manager role)",
        )
        
    return await service.record_movement(
        pharmacy_id=pharmacy_id,
        user_id=str(context.user["_id"]),
        payload=payload,
        idempotency_key=idempotency_key,
    )

@router.get("/movements/summary", response_model=list[MovementDaySummary])
async def summarize_stock_movements(
    pharmacy_id: str,
    context: Annotated[TenantContext, Depends(get_tenant_context)],
    service: Annotated[InventoryService, Depends(get_inventory_service)],
    days: Annotated[int, Query(ge=1, le=30)] = 7,
):
    return await service.summarize_movements(pharmacy_id, days=days)

@router.get("/movements", response_model=list[MovementResponse])
async def list_stock_movements(
    pharmacy_id: str,
    context: Annotated[TenantContext, Depends(get_tenant_context)],
    service: Annotated[InventoryService, Depends(get_inventory_service)],
    product_id: Annotated[str | None, Query(description="Filter by specific product")] = None,
    skip: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
):
    return await service.list_movements(pharmacy_id, product_id=product_id, skip=skip, limit=limit)
