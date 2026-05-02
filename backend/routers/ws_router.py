"""WebSocket endpoint for real-time session sync."""
import logging
from typing import Optional

from fastapi import APIRouter, Query, WebSocket, WebSocketDisconnect

from auth import decode_jwt, get_user_by_session_token
from db import db
from ws_manager import manager

logger = logging.getLogger(__name__)
router = APIRouter()


async def _resolve_user_from_token(token: str) -> Optional[dict]:
    if not token:
        return None
    payload = decode_jwt(token)
    if payload and payload.get('user_id'):
        return await db.users.find_one({'user_id': payload['user_id']}, {'_id': 0})
    return await get_user_by_session_token(token)


@router.websocket('/api/ws/sessions/{session_id}')
async def session_ws(websocket: WebSocket, session_id: str, token: str = Query(...)):
    user = await _resolve_user_from_token(token)
    if not user:
        await websocket.close(code=4401)
        return
    # Verify membership
    sess = await db.sessions.find_one({'id': session_id}, {'campaign_id': 1, '_id': 0})
    if not sess:
        await websocket.close(code=4404)
        return
    member = await db.campaign_members.find_one(
        {'campaign_id': sess['campaign_id'], 'user_id': user['user_id']},
        {'_id': 0, 'role': 1},
    )
    if not member:
        await websocket.close(code=4403)
        return

    await websocket.accept()
    await manager.join(session_id, websocket, user)

    # Send initial presence list
    await websocket.send_json({
        'type': 'presence_init',
        'users': manager.get_presence(session_id),
    })

    try:
        while True:
            msg = await websocket.receive_json()
            mtype = msg.get('type')
            if mtype == 'ping':
                await websocket.send_json({'type': 'pong'})
            elif mtype == 'cursor' or mtype == 'typing':
                # Pass-through for ephemeral presence events
                await manager.broadcast(session_id, {
                    'type': mtype,
                    'user_id': user.get('user_id'),
                    'name': user.get('name'),
                    'data': msg.get('data'),
                }, exclude=websocket)
    except WebSocketDisconnect:
        await manager.leave(session_id, websocket)
    except Exception as e:
        logger.warning(f'WS error: {e}')
        await manager.leave(session_id, websocket)
