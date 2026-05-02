"""NPC generator: deterministic stats + OpenAI personality."""
import uuid
from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException

from auth import current_user, require_membership
from db import db
from models import NPCGenerationRequest
from npc_generator import build_stat_block, generate_personality, _generate_random_name

router = APIRouter(prefix='/api', tags=['npcs'])


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


@router.post('/campaigns/{campaign_id}/npcs/generate')
async def generate_npc(
    campaign_id: str,
    payload: NPCGenerationRequest,
    user: dict = Depends(current_user),
):
    await require_membership(campaign_id, user['user_id'], allowed_roles=['dm'])
    name = payload.name or _generate_random_name(payload.race)
    stat_block = build_stat_block(
        name=name,
        race=payload.race,
        char_class=payload.char_class,
        subclass=payload.subclass,
        level=payload.level,
        alignment=payload.alignment,
    )
    personality_data = await generate_personality({
        'race': payload.race,
        'char_class': payload.char_class,
        'level': payload.level,
        'alignment': payload.alignment,
        'role_hint': payload.role_hint,
        'name': name,
    })
    npc = {
        'id': str(uuid.uuid4()),
        'campaign_id': campaign_id,
        'created_by': user['user_id'],
        'generation_inputs': payload.model_dump(),
        'stat_block': stat_block,
        'personality': personality_data['personality'],
        'ideal': personality_data['ideal'],
        'bond': personality_data['bond'],
        'flaw': personality_data['flaw'],
        'mannerism': personality_data['mannerism'],
        'backstory': personality_data['backstory'],
        'pinned': False,
        'created_at': _now(),
    }
    await db.npcs_generated.insert_one(dict(npc))
    npc.pop('_id', None)
    return npc


@router.get('/campaigns/{campaign_id}/npcs')
async def list_npcs(campaign_id: str, user: dict = Depends(current_user)):
    await require_membership(campaign_id, user['user_id'])
    npcs = await db.npcs_generated.find({'campaign_id': campaign_id}, {'_id': 0}).sort('created_at', -1).to_list(500)
    return npcs


@router.get('/npcs/{npc_id}')
async def get_npc(npc_id: str, user: dict = Depends(current_user)):
    npc = await db.npcs_generated.find_one({'id': npc_id}, {'_id': 0})
    if not npc:
        raise HTTPException(status_code=404, detail='NPC not found')
    await require_membership(npc['campaign_id'], user['user_id'])
    return npc


@router.delete('/npcs/{npc_id}')
async def delete_npc(npc_id: str, user: dict = Depends(current_user)):
    npc = await db.npcs_generated.find_one({'id': npc_id}, {'_id': 0})
    if not npc:
        raise HTTPException(status_code=404, detail='NPC not found')
    await require_membership(npc['campaign_id'], user['user_id'], allowed_roles=['dm'])
    await db.npcs_generated.delete_one({'id': npc_id})
    return {'ok': True}


@router.put('/npcs/{npc_id}/pin')
async def toggle_pin(npc_id: str, pinned: bool, user: dict = Depends(current_user)):
    npc = await db.npcs_generated.find_one({'id': npc_id}, {'_id': 0})
    if not npc:
        raise HTTPException(status_code=404, detail='NPC not found')
    await require_membership(npc['campaign_id'], user['user_id'], allowed_roles=['dm'])
    await db.npcs_generated.update_one({'id': npc_id}, {'$set': {'pinned': pinned}})
    return {'ok': True}
