"""Auth router — email/password + Emergent Google OAuth."""
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional

import httpx
from fastapi import APIRouter, Cookie, HTTPException, Response, Depends

from auth import (
    current_user,
    create_jwt,
    create_session_token,
    hash_password,
    new_user_id,
    verify_password,
)
from config import settings
from db import db
from models import GoogleAuthPayload, LoginPayload, RegisterPayload, UserPublic

router = APIRouter(prefix='/api/auth', tags=['auth'])


@router.post('/register')
async def register(payload: RegisterPayload):
    existing = await db.users.find_one({'email': payload.email}, {'_id': 0})
    if existing:
        raise HTTPException(status_code=400, detail='Email already registered')

    user_id = new_user_id()
    user_doc = {
        'user_id': user_id,
        'email': payload.email,
        'name': payload.name,
        'auth_provider': 'email',
        'password_hash': hash_password(payload.password),
        'default_role': payload.default_role,
        'created_at': datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(user_doc)
    token = create_jwt(user_id, payload.email)
    user_doc.pop('password_hash', None)
    return {
        'token': token,
        'token_type': 'bearer',
        'user': UserPublic(**user_doc).model_dump(),
    }


@router.post('/login')
async def login(payload: LoginPayload):
    user = await db.users.find_one({'email': payload.email}, {'_id': 0})
    if not user or not user.get('password_hash'):
        raise HTTPException(status_code=401, detail='Invalid credentials')
    if not verify_password(payload.password, user['password_hash']):
        raise HTTPException(status_code=401, detail='Invalid credentials')
    token = create_jwt(user['user_id'], user['email'])
    user_safe = {k: v for k, v in user.items() if k != 'password_hash'}
    return {
        'token': token,
        'token_type': 'bearer',
        'user': UserPublic(**user_safe).model_dump(),
    }


@router.post('/google/session')
async def google_session(payload: GoogleAuthPayload, response: Response):
    """Exchange Emergent OAuth session_id (received in URL fragment) for our session_token cookie."""
    headers = {'X-Session-ID': payload.session_id}
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            r = await client.get(settings.EMERGENT_AUTH_SESSION_URL, headers=headers)
        if r.status_code != 200:
            raise HTTPException(status_code=401, detail='Invalid OAuth session')
        data = r.json()
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=502, detail=f'OAuth gateway error: {e}')

    email = data.get('email')
    name = data.get('name', email.split('@')[0] if email else 'User')
    picture = data.get('picture')
    session_token = data.get('session_token')
    if not email or not session_token:
        raise HTTPException(status_code=502, detail='Bad OAuth response')

    # Get-or-create user
    user = await db.users.find_one({'email': email}, {'_id': 0})
    if not user:
        user_id = new_user_id()
        user = {
            'user_id': user_id,
            'email': email,
            'name': name,
            'picture': picture,
            'auth_provider': 'google',
            'default_role': 'player',
            'created_at': datetime.now(timezone.utc).isoformat(),
        }
        await db.users.insert_one(user)
    else:
        await db.users.update_one(
            {'user_id': user['user_id']},
            {'$set': {'name': name, 'picture': picture}},
        )

    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    await create_session_token(user['user_id'], session_token, expires_at)

    response.set_cookie(
        key='session_token',
        value=session_token,
        httponly=True,
        secure=True,
        samesite='none',
        path='/',
        max_age=7 * 24 * 60 * 60,
    )
    return {
        'user': UserPublic(
            user_id=user['user_id'],
            email=user['email'],
            name=user['name'],
            picture=user.get('picture'),
            default_role=user.get('default_role', 'player'),
        ).model_dump()
    }


@router.get('/me', response_model=UserPublic)
async def me(user: dict = Depends(current_user)):
    return UserPublic(
        user_id=user['user_id'],
        email=user['email'],
        name=user['name'],
        picture=user.get('picture'),
        default_role=user.get('default_role', 'player'),
    )


@router.post('/logout')
async def logout(
    response: Response,
    session_token: Optional[str] = Cookie(None),
):
    if session_token:
        await db.user_sessions.delete_one({'session_token': session_token})
    response.delete_cookie('session_token', path='/')
    return {'ok': True}
