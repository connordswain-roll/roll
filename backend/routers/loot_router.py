"""Loot management with claim system."""
import re
from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from auth import current_user, require_membership
from db import db
from models import InventoryItem, LootClaimPayload, LootCreate, LootItem
from ws_manager import manager

router = APIRouter(prefix='/api', tags=['loot'])


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


async def _campaign_for_session(session_id: str) -> str:
    sess = await db.sessions.find_one({'id': session_id}, {'campaign_id': 1, '_id': 0})
    if not sess:
        raise HTTPException(status_code=404, detail='Session not found')
    return sess['campaign_id']


class SlashCommandPayload(BaseModel):
    command: str  # e.g. "/loot Sword of Wounding x1"


@router.get('/sessions/{session_id}/loot', response_model=List[LootItem])
async def list_loot(session_id: str, user: dict = Depends(current_user)):
    cid = await _campaign_for_session(session_id)
    await require_membership(cid, user['user_id'])
    items = await db.loot_items.find({'session_id': session_id}, {'_id': 0}).sort('created_at', -1).to_list(500)
    return [LootItem(**i) for i in items]


@router.post('/sessions/{session_id}/loot', response_model=LootItem)
async def add_loot(session_id: str, payload: LootCreate, user: dict = Depends(current_user)):
    cid = await _campaign_for_session(session_id)
    await require_membership(cid, user['user_id'], allowed_roles=['dm'])
    item = LootItem(
        session_id=session_id,
        name=payload.name,
        description=payload.description,
        quantity=payload.quantity,
        rarity=payload.rarity,
        added_by_user_id=user['user_id'],
    )
    await db.loot_items.insert_one(item.model_dump())
    await manager.broadcast(session_id, {'type': 'loot_added', 'loot': item.model_dump()})
    return item


@router.post('/sessions/{session_id}/loot/slash')
async def add_loot_slash(
    session_id: str,
    payload: SlashCommandPayload,
    user: dict = Depends(current_user),
):
    """Parse '/loot Item Name xN' — fast entry for DMs."""
    cid = await _campaign_for_session(session_id)
    await require_membership(cid, user['user_id'], allowed_roles=['dm'])
    cmd = payload.command.strip()
    if not cmd.lower().startswith('/loot '):
        raise HTTPException(status_code=400, detail="Command must start with '/loot '")
    rest = cmd[6:].strip()
    qty = 1
    name = rest
    m = re.search(r'\s+x(\d+)$', rest, re.IGNORECASE)
    if m:
        qty = int(m.group(1))
        name = rest[:m.start()].strip()
    if not name:
        raise HTTPException(status_code=400, detail='Missing item name')
    item = LootItem(
        session_id=session_id,
        name=name,
        quantity=qty,
        added_by_user_id=user['user_id'],
    )
    await db.loot_items.insert_one(item.model_dump())
    await manager.broadcast(session_id, {'type': 'loot_added', 'loot': item.model_dump()})
    return item


@router.put('/loot/{loot_id}/claim')
async def claim_loot(
    loot_id: str,
    payload: LootClaimPayload,
    user: dict = Depends(current_user),
):
    item = await db.loot_items.find_one({'id': loot_id}, {'_id': 0})
    if not item:
        raise HTTPException(status_code=404, detail='Loot not found')
    cid = await _campaign_for_session(item['session_id'])
    member = await require_membership(cid, user['user_id'])
    if member['role'] == 'observer':
        raise HTTPException(status_code=403, detail='Observers cannot claim')

    char = await db.characters.find_one({'id': payload.character_id}, {'_id': 0})
    if not char:
        raise HTTPException(status_code=404, detail='Character not found')
    # Player must claim with their own character; DM can claim for any
    if member['role'] == 'player' and char['owner_id'] != user['user_id']:
        raise HTTPException(status_code=403, detail='Cannot claim for another character')

    # Atomic find-and-update: only succeed if not yet claimed
    res = await db.loot_items.update_one(
        {'id': loot_id, 'claimed_by_character_id': None},
        {'$set': {
            'claimed_by_character_id': payload.character_id,
            'claimed_by_user_id': char['owner_id'],
            'claimed_at': _now(),
        }},
    )
    if res.modified_count == 0:
        # Someone else already claimed
        raise HTTPException(
            status_code=409,
            detail='Already claimed by another character',
        )

    # Add to inventory
    inv = InventoryItem(
        character_id=payload.character_id,
        source='loot',
        source_loot_id=loot_id,
        name=item['name'],
        description=item.get('description', ''),
        quantity=item.get('quantity', 1),
        rarity=item.get('rarity', 'common'),
    )
    await db.inventory_items.insert_one(inv.model_dump())

    new_item = await db.loot_items.find_one({'id': loot_id}, {'_id': 0})
    await manager.broadcast(item['session_id'], {
        'type': 'loot_claimed',
        'loot': new_item,
        'character_id': payload.character_id,
        'character_name': char['name'],
    })
    return new_item


@router.put('/loot/{loot_id}/unclaim')
async def unclaim_loot(loot_id: str, user: dict = Depends(current_user)):
    """DM only."""
    item = await db.loot_items.find_one({'id': loot_id}, {'_id': 0})
    if not item:
        raise HTTPException(status_code=404, detail='Loot not found')
    cid = await _campaign_for_session(item['session_id'])
    await require_membership(cid, user['user_id'], allowed_roles=['dm'])
    if item.get('claimed_by_character_id'):
        # Remove from inventory
        await db.inventory_items.delete_many({'source_loot_id': loot_id})
    await db.loot_items.update_one(
        {'id': loot_id},
        {'$set': {
            'claimed_by_character_id': None,
            'claimed_by_user_id': None,
            'claimed_at': None,
        }},
    )
    new_item = await db.loot_items.find_one({'id': loot_id}, {'_id': 0})
    await manager.broadcast(item['session_id'], {'type': 'loot_unclaimed', 'loot': new_item})
    return new_item


@router.delete('/loot/{loot_id}')
async def delete_loot(loot_id: str, user: dict = Depends(current_user)):
    item = await db.loot_items.find_one({'id': loot_id}, {'_id': 0})
    if not item:
        raise HTTPException(status_code=404, detail='Loot not found')
    cid = await _campaign_for_session(item['session_id'])
    await require_membership(cid, user['user_id'], allowed_roles=['dm'])
    await db.inventory_items.delete_many({'source_loot_id': loot_id})
    await db.loot_items.delete_one({'id': loot_id})
    await manager.broadcast(item['session_id'], {'type': 'loot_deleted', 'loot_id': loot_id})
    return {'ok': True}
