"""Authentication: bcrypt password hashing, JWT, and Emergent Google OAuth session token.

Unified `current_user` dependency checks (in order):
  1. Session token cookie (Google OAuth via Emergent)
  2. Bearer token in Authorization header (JWT for email/password OR session token)
"""
from datetime import datetime, timedelta, timezone
from typing import Optional
import uuid

import bcrypt
import jwt
from fastapi import Cookie, Header, HTTPException, status, Request

from config import settings
from db import db


# ----- Password helpers -----
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')


def verify_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))
    except Exception:
        return False


# ----- JWT helpers -----
def create_jwt(user_id: str, email: str) -> str:
    payload = {
        'user_id': user_id,
        'email': email,
        'iat': datetime.now(timezone.utc),
        'exp': datetime.now(timezone.utc) + timedelta(hours=settings.JWT_EXP_HOURS),
    }
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)


def decode_jwt(token: str) -> Optional[dict]:
    try:
        return jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
    except jwt.PyJWTError:
        return None


# ----- Session token helpers (Emergent OAuth) -----
async def create_session_token(user_id: str, session_token: str, expires_at: datetime):
    """Insert a session token row for OAuth login."""
    await db.user_sessions.insert_one({
        'session_token': session_token,
        'user_id': user_id,
        'expires_at': expires_at.isoformat() if isinstance(expires_at, datetime) else expires_at,
        'created_at': datetime.now(timezone.utc).isoformat(),
    })


async def get_user_by_session_token(token: str) -> Optional[dict]:
    sess = await db.user_sessions.find_one({'session_token': token}, {'_id': 0})
    if not sess:
        return None
    expires_at = sess['expires_at']
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        return None
    user = await db.users.find_one({'user_id': sess['user_id']}, {'_id': 0})
    return user


# ----- Auth dependency -----
async def current_user(
    request: Request,
    session_token: Optional[str] = Cookie(None),
    authorization: Optional[str] = Header(None),
) -> dict:
    """
    Resolve current user from cookie or Authorization header.

    Returns the user dict. Raises 401 if not authenticated.
    """
    # 1. Try session_token cookie (OAuth)
    if session_token:
        user = await get_user_by_session_token(session_token)
        if user:
            return user

    # 2. Try Authorization header — could be JWT (email/pw) or session token
    if authorization:
        token = authorization.replace('Bearer ', '').strip()
        # Try JWT first
        payload = decode_jwt(token)
        if payload and payload.get('user_id'):
            user = await db.users.find_one({'user_id': payload['user_id']}, {'_id': 0})
            if user:
                return user
        # Fallback: try as session token
        user = await get_user_by_session_token(token)
        if user:
            return user

    raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Not authenticated')


async def optional_current_user(
    session_token: Optional[str] = Cookie(None),
    authorization: Optional[str] = Header(None),
) -> Optional[dict]:
    try:
        if session_token:
            user = await get_user_by_session_token(session_token)
            if user:
                return user
        if authorization:
            token = authorization.replace('Bearer ', '').strip()
            payload = decode_jwt(token)
            if payload and payload.get('user_id'):
                user = await db.users.find_one({'user_id': payload['user_id']}, {'_id': 0})
                if user:
                    return user
            user = await get_user_by_session_token(token)
            if user:
                return user
    except Exception:
        pass
    return None


def new_user_id() -> str:
    return f'user_{uuid.uuid4().hex[:12]}'


# ----- Campaign role helpers (replaces Supabase RLS) -----
async def get_membership(campaign_id: str, user_id: str) -> Optional[dict]:
    return await db.campaign_members.find_one(
        {'campaign_id': campaign_id, 'user_id': user_id}, {'_id': 0}
    )


async def require_membership(campaign_id: str, user_id: str, allowed_roles: Optional[list] = None) -> dict:
    """Ensure user is a member of campaign with optional role gate."""
    member = await get_membership(campaign_id, user_id)
    if not member:
        raise HTTPException(status_code=403, detail='Not a member of this campaign')
    if allowed_roles and member['role'] not in allowed_roles:
        raise HTTPException(
            status_code=403,
            detail=f'Requires role one of {allowed_roles}, you are {member["role"]}'
        )
    return member
