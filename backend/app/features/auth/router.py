from typing import Annotated
from fastapi import APIRouter, Depends, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.database import get_database
from app.core.tenant import get_current_user
from app.features.auth.schemas import (
    ChangePasswordRequest,
    MessageResponse,
    PharmacyRegisterRequest,
    TokenResponse,
    UserLoginRequest,
    UserResponse,
)
from app.features.auth.service import AuthService

router = APIRouter(prefix="/auth", tags=["Authentication"])


def get_auth_service(db: Annotated[AsyncIOMotorDatabase, Depends(get_database)]) -> AuthService:
    return AuthService(db)


@router.post("/register-pharmacy", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register_pharmacy(
    payload: PharmacyRegisterRequest,
    service: Annotated[AuthService, Depends(get_auth_service)],
):
    return await service.register_pharmacy(payload)


@router.post("/login", response_model=TokenResponse)
async def login(
    payload: UserLoginRequest,
    service: Annotated[AuthService, Depends(get_auth_service)],
):
    return await service.login_user(payload)


@router.get("/me", response_model=UserResponse)
async def me(
    current_user: Annotated[dict, Depends(get_current_user)],
    service: Annotated[AuthService, Depends(get_auth_service)],
):
    return await service.get_user_profile(current_user)


@router.post("/change-password", response_model=MessageResponse)
async def change_password(
    payload: ChangePasswordRequest,
    current_user: Annotated[dict, Depends(get_current_user)],
    service: Annotated[AuthService, Depends(get_auth_service)],
):
    return await service.change_password(current_user, payload)
