"""Combat: encounters + combatants + initiative + HP/conditions/death saves."""
import asyncio
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException

from auth import current_user, require_membership
from db import db
from models import (
    Combatant,
    CombatantCreate,
    CombatantUpdate,
    DeathSaveRoll,
    Encounter,
    EncounterCreate,
    HpChange,
)
from ws_manager import manager

router = APIRouter(prefix='/api', tags=['combat'])


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


async def _broadcast_session(session_id: str, message: dict):
    await manager.broadcast(session_id, message)


async def _resolve_session_id_for_encounter(encounter_id: str) -> str:
    enc = await db.encounters.find_one({'id': encounter_id}, {'session_id': 1, '_id': 0})
    if not enc:
        raise HTTPException(status_code=404, detail='Encounter not found')
    return enc['session_id']


async def _campaign_id_for_session(session_id: str) -> str:
    sess = await db.sessions.find_one({'id': session_id}, {'campaign_id': 1, '_id': 0})
    if not sess:
        raise HTTPException(status_code=404, detail='Session not found')
    return sess['campaign_id']


@router.get('/sessions/{session_id}/encounters', response_model=List[Encounter])
async def list_encounters(session_id: str, user: dict = Depends(current_user)):
    cid = await _campaign_id_for_session(session_id)
    await require_membership(cid, user['user_id'])
    encs = await db.encounters.find({'session_id': session_id}, {'_id': 0}).sort('created_at', -1).to_list(500)
    return [Encounter(**e) for e in encs]


@router.post('/sessions/{session_id}/encounters', response_model=Encounter)
async def create_encounter(
    session_id: str,
    payload: EncounterCreate,
    user: dict = Depends(current_user),
):
    cid = await _campaign_id_for_session(session_id)
    await require_membership(cid, user['user_id'], allowed_roles=['dm'])
    enc = Encounter(
        session_id=session_id,
        name=payload.name,
        surprise_round=payload.surprise_round,
        lair_action_active=payload.lair_action_active,
    )
    await db.encounters.insert_one(enc.model_dump())
    await _broadcast_session(session_id, {'type': 'encounter_created', 'encounter': enc.model_dump()})
    return enc


@router.get('/encounters/{encounter_id}', response_model=Encounter)
async def get_encounter(encounter_id: str, user: dict = Depends(current_user)):
    enc = await db.encounters.find_one({'id': encounter_id}, {'_id': 0})
    if not enc:
        raise HTTPException(status_code=404, detail='Encounter not found')
    cid = await _campaign_id_for_session(enc['session_id'])
    await require_membership(cid, user['user_id'])
    return Encounter(**enc)


@router.delete('/encounters/{encounter_id}')
async def delete_encounter(encounter_id: str, user: dict = Depends(current_user)):
    enc = await db.encounters.find_one({'id': encounter_id}, {'_id': 0})
    if not enc:
        raise HTTPException(status_code=404, detail='Encounter not found')
    cid = await _campaign_id_for_session(enc['session_id'])
    await require_membership(cid, user['user_id'], allowed_roles=['dm'])
    await db.encounters.delete_one({'id': encounter_id})
    await db.combatants.delete_many({'encounter_id': encounter_id})
    await _broadcast_session(enc['session_id'], {'type': 'encounter_deleted', 'encounter_id': encounter_id})
    return {'ok': True}


@router.put('/encounters/{encounter_id}/start')
async def start_encounter(encounter_id: str, user: dict = Depends(current_user)):
    enc = await db.encounters.find_one({'id': encounter_id}, {'_id': 0})
    if not enc:
        raise HTTPException(status_code=404, detail='Encounter not found')
    cid = await _campaign_id_for_session(enc['session_id'])
    await require_membership(cid, user['user_id'], allowed_roles=['dm'])
    # Build sort_order from initiative + dex tiebreaker DESC
    combatants = await db.combatants.find({'encounter_id': encounter_id}, {'_id': 0}).to_list(500)
    combatants.sort(key=lambda c: (-c.get('initiative', 0), -c.get('dex_tiebreaker', 0)))
    for idx, c in enumerate(combatants):
        await db.combatants.update_one({'id': c['id']}, {'$set': {'sort_order': idx}})
    await db.encounters.update_one(
        {'id': encounter_id},
        {'$set': {
            'status': 'active',
            'round_number': 1,
            'current_turn_index': 0,
            'updated_at': _now(),
        }}
    )
    new_enc = await db.encounters.find_one({'id': encounter_id}, {'_id': 0})
    await _broadcast_session(enc['session_id'], {'type': 'encounter_started', 'encounter': new_enc})
    return {'ok': True}


@router.put('/encounters/{encounter_id}/next-turn')
async def next_turn(encounter_id: str, user: dict = Depends(current_user)):
    enc = await db.encounters.find_one({'id': encounter_id}, {'_id': 0})
    if not enc:
        raise HTTPException(status_code=404, detail='Encounter not found')
    cid = await _campaign_id_for_session(enc['session_id'])
    await require_membership(cid, user['user_id'], allowed_roles=['dm'])
    combatants = await db.combatants.find({'encounter_id': encounter_id}, {'_id': 0}).sort('sort_order', 1).to_list(500)
    if not combatants:
        raise HTTPException(status_code=400, detail='No combatants')
    new_index = (enc['current_turn_index'] + 1) % len(combatants)
    new_round = enc['round_number']
    if new_index == 0:
        new_round += 1
        # Reset legendary actions on new round
        for c in combatants:
            if c.get('is_legendary'):
                await db.combatants.update_one(
                    {'id': c['id']},
                    {'$set': {'legendary_actions_remaining': c.get('legendary_actions_max', 0)}},
                )
    await db.encounters.update_one(
        {'id': encounter_id},
        {'$set': {
            'current_turn_index': new_index,
            'round_number': new_round,
            'updated_at': _now(),
        }},
    )
    new_enc = await db.encounters.find_one({'id': encounter_id}, {'_id': 0})
    await _broadcast_session(enc['session_id'], {'type': 'turn_advanced', 'encounter': new_enc})
    return new_enc


@router.put('/encounters/{encounter_id}/end')
async def end_encounter(encounter_id: str, user: dict = Depends(current_user)):
    enc = await db.encounters.find_one({'id': encounter_id}, {'_id': 0})
    if not enc:
        raise HTTPException(status_code=404, detail='Encounter not found')
    cid = await _campaign_id_for_session(enc['session_id'])
    await require_membership(cid, user['user_id'], allowed_roles=['dm'])
    await db.encounters.update_one(
        {'id': encounter_id},
        {'$set': {'status': 'completed', 'updated_at': _now()}},
    )
    new_enc = await db.encounters.find_one({'id': encounter_id}, {'_id': 0})
    await _broadcast_session(enc['session_id'], {'type': 'encounter_ended', 'encounter': new_enc})
    return {'ok': True}


# ---------- COMBATANTS ----------
@router.get('/encounters/{encounter_id}/combatants', response_model=List[Combatant])
async def list_combatants(encounter_id: str, user: dict = Depends(current_user)):
    enc = await db.encounters.find_one({'id': encounter_id}, {'_id': 0})
    if not enc:
        raise HTTPException(status_code=404, detail='Encounter not found')
    cid = await _campaign_id_for_session(enc['session_id'])
    await require_membership(cid, user['user_id'])
    combs = await db.combatants.find({'encounter_id': encounter_id}, {'_id': 0}).sort('sort_order', 1).to_list(500)
    return [Combatant(**c) for c in combs]


@router.post('/encounters/{encounter_id}/combatants')
async def add_combatant(
    encounter_id: str,
    payload: CombatantCreate,
    user: dict = Depends(current_user),
):
    enc = await db.encounters.find_one({'id': encounter_id}, {'_id': 0})
    if not enc:
        raise HTTPException(status_code=404, detail='Encounter not found')
    cid = await _campaign_id_for_session(enc['session_id'])
    await require_membership(cid, user['user_id'], allowed_roles=['dm'])
    created = []
    for i in range(max(1, payload.count)):
        suffix = f' {i+1}' if payload.count > 1 else ''
        c = Combatant(
            encounter_id=encounter_id,
            name=payload.name + suffix,
            type=payload.type,
            source_id=payload.source_id,
            initiative=payload.initiative,
            dex_tiebreaker=payload.dex_tiebreaker,
            hp_current=payload.hp_max,
            hp_max=payload.hp_max,
            ac=payload.ac,
            is_legendary=payload.is_legendary,
            legendary_actions_max=payload.legendary_actions_max,
            legendary_actions_remaining=payload.legendary_actions_max,
            hidden_hp=payload.hidden_hp,
        )
        await db.combatants.insert_one(c.model_dump())
        created.append(c.model_dump())
    await _broadcast_session(enc['session_id'], {
        'type': 'combatants_added',
        'encounter_id': encounter_id,
        'combatants': created,
    })
    return created


@router.put('/combatants/{combatant_id}')
async def update_combatant(
    combatant_id: str,
    payload: CombatantUpdate,
    user: dict = Depends(current_user),
):
    c = await db.combatants.find_one({'id': combatant_id}, {'_id': 0})
    if not c:
        raise HTTPException(status_code=404, detail='Combatant not found')
    enc = await db.encounters.find_one({'id': c['encounter_id']}, {'_id': 0})
    cid = await _campaign_id_for_session(enc['session_id'])
    member = await require_membership(cid, user['user_id'])
    # Players can only update combatants tied to their own character
    if member['role'] == 'player':
        if c['type'] != 'pc':
            raise HTTPException(status_code=403, detail='Players can only edit their own PC')
        if c.get('source_id'):
            char = await db.characters.find_one({'id': c['source_id']}, {'_id': 0})
            if not char or char['owner_id'] != user['user_id']:
                raise HTTPException(status_code=403, detail='Not your character')
    elif member['role'] == 'observer':
        raise HTTPException(status_code=403, detail='Observers cannot edit')

    update = {k: v for k, v in payload.model_dump(exclude_unset=True).items() if v is not None}
    if update:
        await db.combatants.update_one({'id': combatant_id}, {'$set': update})
    new_c = await db.combatants.find_one({'id': combatant_id}, {'_id': 0})
    await _broadcast_session(enc['session_id'], {
        'type': 'combatant_updated',
        'combatant': new_c,
    })
    return new_c


@router.delete('/combatants/{combatant_id}')
async def delete_combatant(combatant_id: str, user: dict = Depends(current_user)):
    c = await db.combatants.find_one({'id': combatant_id}, {'_id': 0})
    if not c:
        raise HTTPException(status_code=404, detail='Combatant not found')
    enc = await db.encounters.find_one({'id': c['encounter_id']}, {'_id': 0})
    cid = await _campaign_id_for_session(enc['session_id'])
    await require_membership(cid, user['user_id'], allowed_roles=['dm'])
    await db.combatants.delete_one({'id': combatant_id})
    await _broadcast_session(enc['session_id'], {
        'type': 'combatant_deleted',
        'combatant_id': combatant_id,
        'encounter_id': c['encounter_id'],
    })
    return {'ok': True}


@router.put('/combatants/{combatant_id}/hp')
async def change_hp(combatant_id: str, payload: HpChange, user: dict = Depends(current_user)):
    c = await db.combatants.find_one({'id': combatant_id}, {'_id': 0})
    if not c:
        raise HTTPException(status_code=404, detail='Combatant not found')
    enc = await db.encounters.find_one({'id': c['encounter_id']}, {'_id': 0})
    cid = await _campaign_id_for_session(enc['session_id'])
    member = await require_membership(cid, user['user_id'])
    # DM can edit any HP; player can edit own PC HP
    if member['role'] == 'player':
        if c['type'] != 'pc' or not c.get('source_id'):
            raise HTTPException(status_code=403, detail='Players can only edit their own PC HP')
        char = await db.characters.find_one({'id': c['source_id']}, {'_id': 0})
        if not char or char['owner_id'] != user['user_id']:
            raise HTTPException(status_code=403, detail='Not your character')
    elif member['role'] == 'observer':
        raise HTTPException(status_code=403, detail='Observers cannot edit')

    delta = payload.delta
    new_hp = c['hp_current']
    new_temp_hp = c.get('temp_hp', 0)
    if delta < 0:
        # Damage — absorbed by temp_hp first
        damage = abs(delta)
        if new_temp_hp > 0:
            absorbed = min(new_temp_hp, damage)
            new_temp_hp -= absorbed
            damage -= absorbed
        new_hp -= damage
    else:
        new_hp = min(c['hp_max'], new_hp + delta)

    update = {'hp_current': max(-c['hp_max'], new_hp), 'temp_hp': new_temp_hp}

    is_unconscious = c.get('is_unconscious', False)
    is_dead = c.get('is_dead', False)

    if new_hp <= 0:
        if c['type'] == 'pc':
            update['is_unconscious'] = True
            # Massive damage rule: instakill if damage exceeds max HP at 0
            if delta < 0 and abs(delta) >= c['hp_max'] + abs(min(0, c['hp_current'])):
                update['is_dead'] = True
            update['hp_current'] = 0
        else:
            # Monster/NPC at 0 = dead
            update['is_dead'] = True
            update['is_unconscious'] = True
            update['hp_current'] = 0
    elif new_hp > 0 and (is_unconscious or is_dead):
        # Healed back
        update['is_unconscious'] = False
        update['is_dead'] = False
        update['death_saves'] = {'successes': 0, 'failures': 0}

    await db.combatants.update_one({'id': combatant_id}, {'$set': update})
    new_c = await db.combatants.find_one({'id': combatant_id}, {'_id': 0})
    await _broadcast_session(enc['session_id'], {
        'type': 'combatant_hp_changed',
        'combatant': new_c,
        'delta': delta,
        'damage_type': payload.damage_type,
    })
    return new_c


@router.put('/combatants/{combatant_id}/death-save')
async def death_save(
    combatant_id: str,
    payload: DeathSaveRoll,
    user: dict = Depends(current_user),
):
    c = await db.combatants.find_one({'id': combatant_id}, {'_id': 0})
    if not c:
        raise HTTPException(status_code=404, detail='Combatant not found')
    enc = await db.encounters.find_one({'id': c['encounter_id']}, {'_id': 0})
    cid = await _campaign_id_for_session(enc['session_id'])
    member = await require_membership(cid, user['user_id'])
    if member['role'] == 'player':
        if c['type'] != 'pc':
            raise HTTPException(status_code=403, detail='Death saves only for PCs')
        char = await db.characters.find_one({'id': c.get('source_id')}, {'_id': 0})
        if not char or char['owner_id'] != user['user_id']:
            raise HTTPException(status_code=403, detail='Not your character')

    saves = dict(c.get('death_saves') or {'successes': 0, 'failures': 0})
    update = {}
    if payload.roll == 20:
        # Nat 20: regain 1 hp
        update.update({
            'death_saves': {'successes': 0, 'failures': 0},
            'hp_current': 1,
            'is_unconscious': False,
        })
    elif payload.roll == 1:
        saves['failures'] = saves.get('failures', 0) + 2
        update['death_saves'] = saves
    elif payload.roll >= 10:
        saves['successes'] = saves.get('successes', 0) + 1
        update['death_saves'] = saves
    else:
        saves['failures'] = saves.get('failures', 0) + 1
        update['death_saves'] = saves

    if update.get('death_saves', {}).get('failures', 0) >= 3:
        update['is_dead'] = True
    if update.get('death_saves', {}).get('successes', 0) >= 3:
        update['is_unconscious'] = True  # stable but still unconscious
        update['death_saves'] = {'successes': 0, 'failures': 0}

    await db.combatants.update_one({'id': combatant_id}, {'$set': update})
    new_c = await db.combatants.find_one({'id': combatant_id}, {'_id': 0})
    await _broadcast_session(enc['session_id'], {
        'type': 'combatant_death_save',
        'combatant': new_c,
        'roll': payload.roll,
    })
    return new_c


@router.post('/encounters/{encounter_id}/auto-roll-monsters')
async def auto_roll_monsters(encounter_id: str, user: dict = Depends(current_user)):
    """Auto-roll initiative for all non-PC combatants who don't have one set."""
    import random
    enc = await db.encounters.find_one({'id': encounter_id}, {'_id': 0})
    if not enc:
        raise HTTPException(status_code=404, detail='Encounter not found')
    cid = await _campaign_id_for_session(enc['session_id'])
    await require_membership(cid, user['user_id'], allowed_roles=['dm'])
    combatants = await db.combatants.find({'encounter_id': encounter_id}, {'_id': 0}).to_list(500)
    for c in combatants:
        if c['type'] != 'pc' and c.get('initiative', 0) == 0:
            roll = random.randint(1, 20) + c.get('dex_tiebreaker', 0)
            await db.combatants.update_one({'id': c['id']}, {'$set': {'initiative': roll}})
    new_combs = await db.combatants.find({'encounter_id': encounter_id}, {'_id': 0}).to_list(500)
    await _broadcast_session(enc['session_id'], {
        'type': 'initiative_rolled',
        'encounter_id': encounter_id,
        'combatants': new_combs,
    })
    return new_combs
