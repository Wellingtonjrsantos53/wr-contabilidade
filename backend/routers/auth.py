"""Admin cookie-session login for the WR Contabilidade admin area."""

import os
import uuid
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import APIRouter, HTTPException, Request, Response
from passlib.hash import pbkdf2_sha256

from lib.db import db
from models.auth import AdminMe, LoginRequest

router = APIRouter(prefix="/auth")

COOKIE_NAME = "wr_admin_session"
SESSION_HOURS = 12
MAX_FAILS = 5
LOCK_MINUTES = 15


def _secret() -> str:
    return os.environ["JWT_SECRET"]


async def seed_admin() -> None:
    """Upsert the single admin from env (password stored only as a hash)."""
    username = os.environ.get("ADMIN_USERNAME")
    password = os.environ.get("ADMIN_PASSWORD")
    if not username or not password:
        return
    existing = await db.admins.find_one({"username_lower": username.lower()})
    if existing and pbkdf2_sha256.verify(password, existing["password_hash"]):
        return
    await db.admins.update_one(
        {"username_lower": username.lower()},
        {
            "$set": {"username": username, "password_hash": pbkdf2_sha256.hash(password)},
            "$setOnInsert": {"id": str(uuid.uuid4()), "username_lower": username.lower()},
        },
        upsert=True,
    )


def current_admin(request: Request) -> str:
    token = request.cookies.get(COOKIE_NAME)
    if not token:
        raise HTTPException(status_code=401, detail="Não autenticado")
    try:
        payload = jwt.decode(token, _secret(), algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Sessão inválida ou expirada")
    return payload["sub"]


@router.post("/login", response_model=AdminMe)
async def login(body: LoginRequest, response: Response):
    key = body.username.strip().lower()
    now = datetime.now(timezone.utc)
    window_start = now - timedelta(minutes=LOCK_MINUTES)
    fails = await db.login_attempts.count_documents({"key": key, "at": {"$gte": window_start}})
    if fails >= MAX_FAILS:
        raise HTTPException(status_code=429, detail="Muitas tentativas. Aguarde 15 minutos e tente novamente.")

    admin = await db.admins.find_one({"username_lower": key})
    if not admin or not pbkdf2_sha256.verify(body.password, admin["password_hash"]):
        await db.login_attempts.insert_one({"key": key, "at": now})
        raise HTTPException(status_code=401, detail="Usuário ou senha inválidos")

    await db.login_attempts.delete_many({"key": key})
    token = jwt.encode(
        {"sub": admin["username"], "exp": now + timedelta(hours=SESSION_HOURS)}, _secret(), algorithm="HS256"
    )
    response.set_cookie(
        COOKIE_NAME, token, max_age=SESSION_HOURS * 3600, httponly=True, secure=True, samesite="lax", path="/"
    )
    return AdminMe(username=admin["username"])


@router.get("/me", response_model=AdminMe)
async def me(request: Request):
    return AdminMe(username=current_admin(request))


@router.post("/logout")
async def logout(response: Response):
    response.delete_cookie(COOKIE_NAME, path="/", secure=True, httponly=True, samesite="lax")
    return {"ok": True}
