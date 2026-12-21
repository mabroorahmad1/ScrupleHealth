from contextlib import asynccontextmanager
import logging
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pymongo.errors import PyMongoError
from app.core.config import settings
from app.core.database import close_mongo_connection, connect_to_mongo, db_instance
from app.features import auth, inventory, pharmacies, products

logging.basicConfig(level=getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO))
logger = logging.getLogger("scruple_health")

@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        await connect_to_mongo()
    except (PyMongoError, OSError) as exc:
        logger.warning("MongoDB connection notice: %s", exc)
    yield
    await close_mongo_connection()

app = FastAPI(
    title="Scruple Health API",
    version="1.0.0",
    description="Multi-tenant Pharmacy Operations Platform API",
    lifespan=lifespan,
)

# CORS configuration (strip trailing slashes so pasted URLs always match browser Origin header)
origins = [origin.strip().rstrip("/") for origin in settings.CORS_ORIGINS.split(",") if origin.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(PyMongoError)
async def pymongo_exception_handler(_request: Request, exc: PyMongoError) -> JSONResponse:
    logger.error("Database operation failed: %s", exc)
    return JSONResponse(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        content={"detail": "Database service temporarily unavailable. Please try again."},
    )


for feature in (auth, pharmacies, products, inventory):
    app.include_router(feature.router, prefix="/api/v1")

@app.get("/", status_code=status.HTTP_200_OK, tags=["System"])
async def root():
    return {"service": "Scruple Health API", "status": "ok"}


@app.get("/health", status_code=status.HTTP_200_OK, tags=["System"])
async def health_check():
    """System health check verifying database and replica set status."""
    db_status = "unconnected"
    replica_set_ok = False
    
    if db_instance.client is not None:
        try:
            admin_db = db_instance.client.admin
            server_status = await admin_db.command("ping")
            if server_status.get("ok") == 1:
                db_status = "connected"
                
            hello = await admin_db.command("hello")
            replica_set_ok = bool(hello.get("setName"))
        except (PyMongoError, OSError) as exc:
            logger.warning("Database health check degraded: %s", exc)
            db_status = "degraded"

    return {
        "status": "healthy" if db_status == "connected" else "degraded",
        "database": db_status,
        "replica_set_active": replica_set_ok,
        "service": "Scruple Health API",
    }
