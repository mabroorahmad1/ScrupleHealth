from datetime import datetime
from pydantic import BaseModel, EmailStr, Field
from app.core.schemas import StrictRequestModel

class PharmacyRegisterRequest(StrictRequestModel):
    # Organization (Pharmacy) details
    pharmacy_name: str = Field(min_length=2, max_length=120)
    license_number: str = Field(min_length=3, max_length=60)
    country: str = Field(min_length=2, max_length=100)
    address: str = Field(min_length=3, max_length=200)
    phone: str | None = Field(default=None, max_length=40)
    # Owner account details
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, description="Minimum 8 characters")

class UserLoginRequest(StrictRequestModel):
    email: EmailStr
    password: str

class ChangePasswordRequest(StrictRequestModel):
    current_password: str = Field(min_length=1)
    new_password: str = Field(min_length=8, description="Minimum 8 characters")

class MessageResponse(BaseModel):
    success: bool = True
    detail: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in_seconds: int = 86400  # 24 hours
    pharmacy_id: str

class UserResponse(BaseModel):
    id: str
    pharmacy_id: str
    email: str
    full_name: str
    role: str | None = None
    created_at: datetime
