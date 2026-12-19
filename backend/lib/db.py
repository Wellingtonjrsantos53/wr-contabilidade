"""Shared Mongo handle — import `client`/`db` from here (server.py, routers, seed.py)."""

import logging
import os
from pathlib import Path

from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import ASCENDING, DESCENDING, IndexModel

load_dotenv(Path(__file__).parent.parent / ".env")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

logger = logging.getLogger(__name__)

# One entry per collection: every field a route filters, sorts, or dedupes on. Applied by ensure_indexes() at startup.
INDEXES: dict[str, list[IndexModel]] = {
    "status_checks": [IndexModel([("timestamp", DESCENDING)], name="timestamp_desc")],
    "admins": [IndexModel([("username_lower", ASCENDING)], name="username_lower", unique=True)],
    "clients": [
        IndexModel([("id", ASCENDING)], name="id", unique=True),
        IndexModel([("username_lower", ASCENDING)], name="username_lower", unique=True),
        IndexModel([("name_lower", ASCENDING)], name="name_lower"),
    ],
    "tickets": [
        IndexModel([("id", ASCENDING)], name="id", unique=True),
        IndexModel([("client_id", ASCENDING), ("created_at", DESCENDING)], name="client_created"),
        IndexModel([("created_at", DESCENDING)], name="created_desc"),
    ],
    "ticket_files": [IndexModel([("id", ASCENDING)], name="id", unique=True)],
    "contacts": [
        IndexModel([("id", ASCENDING)], name="id", unique=True),
        IndexModel([("ip", ASCENDING), ("created_at", DESCENDING)], name="ip_created"),
        IndexModel([("created_at", DESCENDING)], name="created_desc"),
    ],
    "collaborators": [
        IndexModel([("id", ASCENDING)], name="id", unique=True),
        IndexModel([("client_id", ASCENDING), ("matricula", ASCENDING)], name="client_matricula", unique=True),
        IndexModel([("client_id", ASCENDING), ("nome_lower", ASCENDING)], name="client_nome"),
    ],
    "login_attempts": [
        IndexModel([("key", ASCENDING), ("at", ASCENDING)], name="key_at"),
        IndexModel([("at", ASCENDING)], name="at_ttl", expireAfterSeconds=3600),
    ],
}


async def ensure_indexes() -> None:
    for collection, models in INDEXES.items():
        for model in models:  # one at a time so a bad spec skips only itself
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:  # never block boot on an index; the log line names what to fix
                logger.error("ensure_indexes(%s.%s): %s", collection, model.document["name"], exc)
