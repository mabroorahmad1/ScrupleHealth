import asyncio
import logging
from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from pymongo.errors import PyMongoError
from app.core.config import settings

logger = logging.getLogger("scruple_health.database")

MONGO_SERVER_SELECTION_TIMEOUT_MS = 5_000
MONGO_CONNECT_TIMEOUT_MS = 5_000
MONGO_SOCKET_TIMEOUT_MS = 10_000

VALID_ROLES = ["Owner", "Manager", "Pharmacist", "Technician"]

COLLECTION_SCHEMAS: dict[str, dict] = {
    "pharmacies": {
        "$jsonSchema": {
            "bsonType": "object",
            "required": ["name", "license_number", "country", "currency", "address", "is_deleted", "created_at", "updated_at"],
            "properties": {
                "_id": {"bsonType": "objectId"},
                "name": {"bsonType": "string"},
                "license_number": {"bsonType": "string"},
                "country": {"bsonType": "string"},
                "currency": {"bsonType": "string"},
                "address": {"bsonType": "string"},
                "phone": {"bsonType": ["string", "null"]},
                "is_deleted": {"bsonType": "bool"},
                "deleted_at": {"bsonType": ["date", "null"]},
                "created_at": {"bsonType": "date"},
                "updated_at": {"bsonType": "date"},
            },
        }
    },
    "users": {
        "$jsonSchema": {
            "bsonType": "object",
            "required": ["pharmacy_id", "email", "hashed_password", "full_name", "role", "is_deleted", "created_at", "updated_at"],
            "properties": {
                "_id": {"bsonType": "objectId"},
                "pharmacy_id": {"bsonType": "objectId"},
                "email": {"bsonType": "string"},
                "hashed_password": {"bsonType": "string"},
                "full_name": {"bsonType": "string"},
                "role": {"enum": VALID_ROLES},
                "is_deleted": {"bsonType": "bool"},
                "deleted_at": {"bsonType": ["date", "null"]},
                "created_at": {"bsonType": "date"},
                "updated_at": {"bsonType": "date"},
            },
        }
    },
    "memberships": {
        "$jsonSchema": {
            "bsonType": "object",
            "required": ["pharmacy_id", "user_id", "role", "is_deleted", "created_at", "updated_at"],
            "properties": {
                "_id": {"bsonType": "objectId"},
                "pharmacy_id": {"bsonType": "objectId"},
                "user_id": {"bsonType": "objectId"},
                "role": {"enum": VALID_ROLES},
                "is_deleted": {"bsonType": "bool"},
                "deleted_at": {"bsonType": ["date", "null"]},
                "created_at": {"bsonType": "date"},
                "updated_at": {"bsonType": "date"},
            },
        }
    },
    "products": {
        "$jsonSchema": {
            "bsonType": "object",
            "required": ["pharmacy_id", "name", "sku", "barcode", "category", "unit_price", "quantity_on_hand", "reorder_threshold", "is_deleted", "created_at", "updated_at"],
            "properties": {
                "_id": {"bsonType": "objectId"},
                "pharmacy_id": {"bsonType": "objectId"},
                "name": {"bsonType": "string"},
                "sku": {"bsonType": "string"},
                "barcode": {"bsonType": "string"},
                "category": {"bsonType": "string"},
                "dosage_form": {"bsonType": ["string", "null"]},
                "strength": {"bsonType": ["string", "null"]},
                "unit_price": {"bsonType": ["double", "int", "decimal"]},
                "quantity_on_hand": {"bsonType": "int"},
                "reorder_threshold": {"bsonType": "int"},
                "is_deleted": {"bsonType": "bool"},
                "deleted_at": {"bsonType": ["date", "null"]},
                "created_at": {"bsonType": "date"},
                "updated_at": {"bsonType": "date"},
            },
        }
    },
    "movements": {
        "$jsonSchema": {
            "bsonType": "object",
            "required": [
                "pharmacy_id",
                "product_id",
                "product_name",
                "type",
                "quantity_delta",
                "quantity_after",
                "reason",
                "created_by_user_id",
                "is_deleted",
                "created_at",
            ],
            "properties": {
                "_id": {"bsonType": "objectId"},
                "pharmacy_id": {"bsonType": "objectId"},
                "product_id": {"bsonType": "objectId"},
                "product_name": {"bsonType": "string"},
                "type": {"enum": ["receipt", "issue", "return", "adjustment", "dispense"]},
                "quantity_delta": {"bsonType": "int"},
                "quantity_after": {"bsonType": "int"},
                "reason": {"bsonType": "string"},
                "reference_id": {"bsonType": ["string", "null"]},
                "created_by_user_id": {"bsonType": "objectId"},
                "is_deleted": {"bsonType": "bool"},
                "deleted_at": {"bsonType": ["date", "null"]},
                "created_at": {"bsonType": "date"},
            },
        }
    },
    "idempotency_keys": {
        "$jsonSchema": {
            "bsonType": "object",
            "required": ["pharmacy_id", "key", "response", "is_deleted", "created_at"],
            "properties": {
                "_id": {"bsonType": "objectId"},
                "pharmacy_id": {"bsonType": "objectId"},
                "key": {"bsonType": "string"},
                "response": {"bsonType": "object"},
                "is_deleted": {"bsonType": "bool"},
                "deleted_at": {"bsonType": ["date", "null"]},
                "created_at": {"bsonType": "date"},
            },
        }
    },
}


def to_object_id(value: str | ObjectId) -> ObjectId:
    """Convert a string or ObjectId into a BSON ObjectId."""
    if isinstance(value, ObjectId):
        return value
    return ObjectId(value)


class Database:
    client: AsyncIOMotorClient | None = None
    db: AsyncIOMotorDatabase | None = None
    loop_id: int | None = None
    indexes_ready: bool = False


db_instance = Database()


async def ensure_schemas(db: AsyncIOMotorDatabase):
    """Apply MongoDB JSON Schema validators enforcing ObjectId foreign keys and valid roles."""
    existing = set(await db.list_collection_names())
    for name, validator in COLLECTION_SCHEMAS.items():
        try:
            if name not in existing:
                await db.create_collection(name, validator=validator, validationLevel="moderate")
            else:
                await db.command(
                    "collMod",
                    name,
                    validator=validator,
                    validationLevel="moderate",
                )
        except (PyMongoError, NotImplementedError, AttributeError) as exc:
            # Gracefully skip if running against a mock/in-memory MongoDB that lacks collMod
            logger.debug("Skipping schema validator enforcement for %s: %s", name, exc)


async def ensure_indexes(db: AsyncIOMotorDatabase):
    """Create strict multi-tenant isolation and uniqueness indexes."""
    active_filter = {"is_deleted": False}
    await db.pharmacies.create_index(
        "license_number",
        unique=True,
        partialFilterExpression=active_filter,
    )
    await db.users.create_index(
        "email",
        unique=True,
        partialFilterExpression=active_filter,
    )
    await db.users.create_index("pharmacy_id")
    # Strict 1-user-to-1-organization rule: a user can have at most one active membership
    await db.memberships.create_index(
        "user_id",
        unique=True,
        partialFilterExpression=active_filter,
    )
    await db.memberships.create_index([("pharmacy_id", 1), ("user_id", 1)])
    await db.products.create_index(
        [("pharmacy_id", 1), ("sku", 1)],
        unique=True,
        partialFilterExpression=active_filter,
    )
    await db.products.create_index(
        [("pharmacy_id", 1), ("barcode", 1)],
        unique=True,
        partialFilterExpression=active_filter,
    )
    await db.movements.create_index([("pharmacy_id", 1), ("created_at", -1)])
    await db.idempotency_keys.create_index(
        [("pharmacy_id", 1), ("key", 1)],
        unique=True,
        partialFilterExpression=active_filter,
    )


def _create_motor_client() -> AsyncIOMotorClient:
    return AsyncIOMotorClient(
        settings.MONGO_URI,
        serverSelectionTimeoutMS=MONGO_SERVER_SELECTION_TIMEOUT_MS,
        connectTimeoutMS=MONGO_CONNECT_TIMEOUT_MS,
        socketTimeoutMS=MONGO_SOCKET_TIMEOUT_MS,
    )


def _current_loop_id() -> int | None:
    try:
        return id(asyncio.get_running_loop())
    except RuntimeError:
        return None


async def connect_to_mongo():
    db_instance.client = _create_motor_client()
    db_instance.db = db_instance.client[settings.DB_NAME]
    db_instance.loop_id = _current_loop_id()
    if not db_instance.indexes_ready:
        await ensure_schemas(db_instance.db)
        await ensure_indexes(db_instance.db)
        db_instance.indexes_ready = True


async def close_mongo_connection():
    if db_instance.client is not None:
        db_instance.client.close()
        db_instance.client = None
        db_instance.db = None
        db_instance.loop_id = None


def get_database() -> AsyncIOMotorDatabase:
    loop_id = _current_loop_id()
    if db_instance.db is None or (loop_id is not None and db_instance.loop_id != loop_id):
        db_instance.client = _create_motor_client()
        db_instance.db = db_instance.client[settings.DB_NAME]
        db_instance.loop_id = loop_id
    return db_instance.db
