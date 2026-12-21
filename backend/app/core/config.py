from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_WEAK_SECRET_MARKERS = (
    "replace_with",
    "change_me",
    "changeme",
    "your-secret",
    "secret-key",
    "example",
)


class Settings(BaseSettings):
    ENVIRONMENT: str = "development"
    PORT: int = 8000
    LOG_LEVEL: str = "info"
    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000"

    # Database
    MONGO_URI: str = "mongodb://localhost:27017/scruple_health?replicaSet=rs0"
    DB_NAME: str = "scruple_health"

    # JWT Authentication (Max 24h = 1440 minutes)
    JWT_SECRET_KEY: str
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 1440

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    @model_validator(mode="after")
    def validate_security(self) -> "Settings":
        secret = self.JWT_SECRET_KEY.strip() if self.JWT_SECRET_KEY else ""
        if not secret:
            raise ValueError("JWT_SECRET_KEY must be set in environment or backend/.env")

        if self.ENVIRONMENT.strip().lower() == "production":
            if len(secret) < 32:
                raise ValueError("JWT_SECRET_KEY must be at least 32 characters in production")
            lowered = secret.lower()
            if any(marker in lowered for marker in _WEAK_SECRET_MARKERS):
                raise ValueError("JWT_SECRET_KEY cannot use a placeholder value in production")
            if "localhost" in self.MONGO_URI.lower() or "127.0.0.1" in self.MONGO_URI:
                raise ValueError("MONGO_URI cannot point to localhost in production")
        return self


settings = Settings()
