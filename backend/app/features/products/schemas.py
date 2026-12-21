from datetime import datetime
from decimal import Decimal
from typing import Annotated
from bson.decimal128 import Decimal128
from pydantic import BaseModel, BeforeValidator, Field, PlainSerializer
from app.core.schemas import StrictRequestModel


def _coerce_money_decimal(value: object) -> object:
    if isinstance(value, Decimal128):
        return value.to_decimal().quantize(Decimal("0.01"))
    if isinstance(value, float):
        return Decimal(str(value)).quantize(Decimal("0.01"))
    if isinstance(value, int) and not isinstance(value, bool):
        return Decimal(value).quantize(Decimal("0.01"))
    if isinstance(value, Decimal):
        return value.quantize(Decimal("0.01"))
    return value


MoneyInput = Annotated[
    Decimal,
    BeforeValidator(_coerce_money_decimal),
    Field(ge=Decimal("0"), max_digits=12, decimal_places=2),
]

MoneyAmount = Annotated[
    Decimal,
    BeforeValidator(_coerce_money_decimal),
    Field(ge=Decimal("0"), max_digits=12, decimal_places=2),
    PlainSerializer(float, return_type=float, when_used="json"),
]


class ProductCreateRequest(StrictRequestModel):
    name: str = Field(min_length=2, max_length=150)
    sku: str = Field(min_length=3, max_length=60)
    barcode: str = Field(min_length=3, max_length=60)
    category: str = Field(default="General", max_length=60)
    dosage_form: str | None = Field(default=None, max_length=50)  # e.g., Tablet, Capsule, Syrup
    strength: str | None = Field(default=None, max_length=50)     # e.g., 500mg, 10ml
    unit_price: MoneyInput
    reorder_threshold: int = Field(default=10, ge=0)
    initial_quantity: int = Field(default=0, ge=0)


class ProductUpdateRequest(StrictRequestModel):
    name: str | None = Field(default=None, min_length=2, max_length=150)
    category: str | None = Field(default=None, max_length=60)
    dosage_form: str | None = Field(default=None, max_length=50)
    strength: str | None = Field(default=None, max_length=50)
    unit_price: MoneyInput | None = None
    reorder_threshold: int | None = Field(default=None, ge=0)


class ProductResponse(BaseModel):
    id: str
    pharmacy_id: str
    name: str
    sku: str
    barcode: str
    category: str
    dosage_form: str | None = None
    strength: str | None = None
    unit_price: MoneyAmount
    quantity_on_hand: int = 0
    reorder_threshold: int
    is_deleted: bool = False
    created_at: datetime
    updated_at: datetime
