from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field, model_validator
from app.core.schemas import StrictRequestModel

MovementType = Literal["receipt", "issue", "return", "adjustment", "dispense"]
AdjustmentDirection = Literal["increase", "decrease"]

class MovementCreateRequest(StrictRequestModel):
    product_id: str
    type: MovementType
    quantity: int = Field(gt=0, description="Quantity to move (must be positive integer)")
    direction: AdjustmentDirection | None = Field(
        default=None,
        description="Required if type is 'adjustment' to specify increase or decrease",
    )
    reason: str = Field(min_length=3, max_length=200)
    reference_id: str | None = Field(default=None, max_length=100)

    @model_validator(mode="after")
    def validate_adjustment_direction(self) -> "MovementCreateRequest":
        if self.type == "adjustment" and self.direction is None:
            raise ValueError("direction ('increase' or 'decrease') is required for stock adjustments")
        return self

class MovementResponse(BaseModel):
    id: str
    pharmacy_id: str
    product_id: str
    product_name: str
    type: MovementType
    quantity_delta: int
    quantity_after: int
    reason: str
    reference_id: str | None = None
    created_by_user_id: str
    created_at: datetime


class MovementDaySummary(BaseModel):
    date: str
    inbound: int
    outbound: int
