"""WebSocket connection manager — broadcasts events per session channel."""
import asyncio
import logging
from typing import Dict, Set, Optional
from fastapi import WebSocket

logger = logging.getLogger(__name__)


class ConnectionManager:
    def __init__(self):
        # session_id -> {websocket: user_info_dict}
        self._channels: Dict[str, Dict[WebSocket, dict]] = {}
        self._lock = asyncio.Lock()

    async def join(self, session_id: str, ws: WebSocket, user: dict):
        async with self._lock:
            self._channels.setdefault(session_id, {})[ws] = user
        # Notify others of presence
        await self.broadcast(session_id, {
            'type': 'presence_join',
            'user': {'user_id': user.get('user_id'), 'name': user.get('name'), 'email': user.get('email')},
        }, exclude=ws)

    async def leave(self, session_id: str, ws: WebSocket):
        user = None
        async with self._lock:
            if session_id in self._channels and ws in self._channels[session_id]:
                user = self._channels[session_id].pop(ws)
                if not self._channels[session_id]:
                    del self._channels[session_id]
        if user:
            await self.broadcast(session_id, {
                'type': 'presence_leave',
                'user': {'user_id': user.get('user_id'), 'name': user.get('name')},
            })

    async def broadcast(self, session_id: str, message: dict, exclude: Optional[WebSocket] = None):
        if session_id not in self._channels:
            return
        dead: list = []
        for ws in list(self._channels[session_id].keys()):
            if ws is exclude:
                continue
            try:
                await ws.send_json(message)
            except Exception as e:
                logger.warning(f'WS send failed: {e}')
                dead.append(ws)
        async with self._lock:
            for ws in dead:
                if session_id in self._channels and ws in self._channels[session_id]:
                    del self._channels[session_id][ws]

    def get_presence(self, session_id: str) -> list:
        if session_id not in self._channels:
            return []
        seen = {}
        for user in self._channels[session_id].values():
            uid = user.get('user_id')
            if uid and uid not in seen:
                seen[uid] = {
                    'user_id': uid,
                    'name': user.get('name'),
                    'email': user.get('email'),
                }
        return list(seen.values())


manager = ConnectionManager()
