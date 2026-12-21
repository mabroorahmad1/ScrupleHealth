from datetime import datetime
from typing import Literal
from pydantic import BaseModel, EmailStr, Field
from app.core.schemas import StrictRequestModel

PharmacyRole = Literal["Owner", "Manager", "Pharmacist", "Technician"]
StaffRole = Literal["Manager", "Pharmacist", "Technician"]

class PharmacyResponse(BaseModel):
    id: str
    name: str
    license_number: str
    country: str | None = None
    currency: str = "USD"
    address: str | None = None
    phone: str | None = None
    role: PharmacyRole | None = None
    created_at: datetime

class PharmacyUpdateRequest(StrictRequestModel):
    address: str | None = Field(default=None, min_length=3, max_length=200)
    phone: str | None = Field(default=None, max_length=40)

class MemberAddRequest(StrictRequestModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, description="Minimum 8 characters")
    role: StaffRole = "Technician"

class MemberResponse(BaseModel):
    id: str
    user_id: str
    pharmacy_id: str
    email: str
    full_name: str
    role: PharmacyRole
    created_at: datetime
