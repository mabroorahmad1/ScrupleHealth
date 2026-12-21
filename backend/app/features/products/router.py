from typing import Annotated
from fastapi import APIRouter, Depends, Query, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.database import get_database
from app.core.tenant import TenantContext, get_tenant_context, require_roles
from app.features.products.schemas import ProductCreateRequest, ProductResponse, ProductUpdateRequest
from app.features.products.service import ProductService

router = APIRouter(prefix="/pharmacies/{pharmacy_id}/products", tags=["Products & Inventory"])

def get_product_service(db: Annotated[AsyncIOMotorDatabase, Depends(get_database)]) -> ProductService:
    return ProductService(db)

@router.post(
    "",
    response_model=ProductResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(["Owner", "Manager", "Pharmacist"]))],
)
async def create_product(
    pharmacy_id: str,
    payload: ProductCreateRequest,
    context: Annotated[TenantContext, Depends(get_tenant_context)],
    service: Annotated[ProductService, Depends(get_product_service)],
):
    return await service.create_product(pharmacy_id, payload, user_id=str(context.user["_id"]))

@router.get("", response_model=list[ProductResponse])
async def list_products(
    pharmacy_id: str,
    context: Annotated[TenantContext, Depends(get_tenant_context)],
    service: Annotated[ProductService, Depends(get_product_service)],
    q: Annotated[str | None, Query(description="Search by name, SKU or barcode")] = None,
    category: Annotated[str | None, Query(description="Filter by category")] = None,
    skip: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
):
    return await service.list_products(pharmacy_id, query=q, category=category, skip=skip, limit=limit)

@router.get("/barcode/{barcode}", response_model=ProductResponse)
async def get_product_by_barcode(
    pharmacy_id: str,
    barcode: str,
    context: Annotated[TenantContext, Depends(get_tenant_context)],
    service: Annotated[ProductService, Depends(get_product_service)],
):
    """Sub-1.5s mobile barcode scanner resolution endpoint."""
    return await service.get_product_by_barcode(pharmacy_id, barcode)

@router.get("/{product_id}", response_model=ProductResponse)
async def get_product(
    pharmacy_id: str,
    product_id: str,
    context: Annotated[TenantContext, Depends(get_tenant_context)],
    service: Annotated[ProductService, Depends(get_product_service)],
):
    return await service.get_product_by_id(pharmacy_id, product_id)

@router.patch(
    "/{product_id}",
    response_model=ProductResponse,
    dependencies=[Depends(require_roles(["Owner", "Manager", "Pharmacist"]))],
)
async def update_product(
    pharmacy_id: str,
    product_id: str,
    payload: ProductUpdateRequest,
    context: Annotated[TenantContext, Depends(get_tenant_context)],
    service: Annotated[ProductService, Depends(get_product_service)],
):
    return await service.update_product(pharmacy_id, product_id, payload)

@router.delete(
    "/{product_id}",
    dependencies=[Depends(require_roles(["Owner", "Manager"]))],
)
async def archive_product(
    pharmacy_id: str,
    product_id: str,
    context: Annotated[TenantContext, Depends(get_tenant_context)],
    service: Annotated[ProductService, Depends(get_product_service)],
):
    """Soft delete (archive) product, preserving history."""
    return await service.soft_delete_product(pharmacy_id, product_id)
