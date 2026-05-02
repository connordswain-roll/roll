"""Characters: PCs created by players (or by DM for NPCs they directly control)."""
from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException

from auth import current_user, require_membership
from db import db
from models import Character, CharacterCreate, CharacterUpdate
from npc_generator import build_spell_slots, proficiency_bonus

router = APIRouter(prefix='/api', tags=['characters'])


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


@router.get('/campaigns/{campaign_id}/characters', response_model=List[Character])
async def list_campaign_characters(campaign_id: str, user: dict = Depends(current_user)):
    await require_membership(campaign_id, user['user_id'])
    chars = await db.characters.find({'campaign_id': campaign_id}, {'_id': 0}).to_list(1000)
    return [Character(**c) for c in chars]


@router.get('/characters/mine', response_model=List[Character])
async def list_my_characters(user: dict = Depends(current_user)):
    chars = await db.characters.find({'owner_id': user['user_id']}, {'_id': 0}).to_list(1000)
    return [Character(**c) for c in chars]


@router.post('/characters', response_model=Character)
async def create_character(payload: CharacterCreate, user: dict = Depends(current_user)):
    await require_membership(payload.campaign_id, user['user_id'])
    abilities = payload.abilities or {'str': 10, 'dex': 10, 'con': 10, 'int': 10, 'wis': 10, 'cha': 10}
    spell_slots = payload.spell_slots
    if spell_slots is None:
        spell_slots = build_spell_slots(payload.char_class, payload.level)
    char = Character(
        owner_id=user['user_id'],
        campaign_id=payload.campaign_id,
        name=payload.name,
        race=payload.race,
        char_class=payload.char_class,
        subclass=payload.subclass,
        level=payload.level,
        alignment=payload.alignment,
        abilities=abilities,
        hp_current=payload.hp_max,
        hp_max=payload.hp_max,
        ac=payload.ac,
        speed=payload.speed,
        proficiency_bonus=proficiency_bonus(payload.level),
        spell_slots=spell_slots,
    )
    await db.characters.insert_one(char.model_dump())
    return char


@router.get('/characters/{character_id}', response_model=Character)
async def get_character(character_id: str, user: dict = Depends(current_user)):
    char = await db.characters.find_one({'id': character_id}, {'_id': 0})
    if not char:
        raise HTTPException(status_code=404, detail='Character not found')
    await require_membership(char['campaign_id'], user['user_id'])
    return Character(**char)


@router.put('/characters/{character_id}', response_model=Character)
async def update_character(
    character_id: str,
    payload: CharacterUpdate,
    user: dict = Depends(current_user),
):
    char = await db.characters.find_one({'id': character_id}, {'_id': 0})
    if not char:
        raise HTTPException(status_code=404, detail='Character not found')
    member = await require_membership(char['campaign_id'], user['user_id'])
    # Owner or DM only
    if char['owner_id'] != user['user_id'] and member['role'] != 'dm':
        raise HTTPException(status_code=403, detail='Not your character')

    update = {k: v for k, v in payload.model_dump(exclude_unset=True).items() if v is not None}
    update['updated_at'] = _now()
    await db.characters.update_one({'id': character_id}, {'$set': update})
    new_doc = await db.characters.find_one({'id': character_id}, {'_id': 0})
    return Character(**new_doc)


@router.delete('/characters/{character_id}')
async def delete_character(character_id: str, user: dict = Depends(current_user)):
    char = await db.characters.find_one({'id': character_id}, {'_id': 0})
    if not char:
        raise HTTPException(status_code=404, detail='Character not found')
    member = await require_membership(char['campaign_id'], user['user_id'])
    if char['owner_id'] != user['user_id'] and member['role'] != 'dm':
        raise HTTPException(status_code=403, detail='Not your character')
    await db.characters.delete_one({'id': character_id})
    await db.inventory_items.delete_many({'character_id': character_id})
    await db.prepared_spell_lists.delete_many({'character_id': character_id})
    return {'ok': True}


@router.post('/characters/{character_id}/long-rest')
async def long_rest(character_id: str, user: dict = Depends(current_user)):
    """Restore HP and all spell slots."""
    char = await db.characters.find_one({'id': character_id}, {'_id': 0})
    if not char:
        raise HTTPException(status_code=404, detail='Character not found')
    if char['owner_id'] != user['user_id']:
        member = await require_membership(char['campaign_id'], user['user_id'])
        if member['role'] != 'dm':
            raise HTTPException(status_code=403, detail='Not your character')
    spell_slots = char.get('spell_slots') or {}
    for level_key, val in spell_slots.items():
        val['current'] = val['max']
    await db.characters.update_one(
        {'id': character_id},
        {'$set': {
            'hp_current': char['hp_max'],
            'temp_hp': 0,
            'spell_slots': spell_slots,
            'death_saves': {'successes': 0, 'failures': 0},
            'updated_at': _now(),
        }},
    )
    return {'ok': True}


# ---------- PREPARED SPELLS ----------
@router.get('/characters/{character_id}/prepared-spells')
async def list_prepared(character_id: str, user: dict = Depends(current_user)):
    char = await db.characters.find_one({'id': character_id}, {'_id': 0})
    if not char:
        raise HTTPException(status_code=404, detail='Character not found')
    await require_membership(char['campaign_id'], user['user_id'])
    prepared = await db.prepared_spell_lists.find({'character_id': character_id}, {'_id': 0}).to_list(1000)
    slugs = [p['spell_slug'] for p in prepared]
    if not slugs:
        return []
    spells = await db.spells_srd.find({'slug': {'$in': slugs}}, {'_id': 0}).to_list(1000)
    return spells


@router.post('/characters/{character_id}/prepared-spells/{spell_slug}')
async def add_prepared(character_id: str, spell_slug: str, user: dict = Depends(current_user)):
    char = await db.characters.find_one({'id': character_id}, {'_id': 0})
    if not char:
        raise HTTPException(status_code=404, detail='Character not found')
    if char['owner_id'] != user['user_id']:
        member = await require_membership(char['campaign_id'], user['user_id'])
        if member['role'] != 'dm':
            raise HTTPException(status_code=403, detail='Not your character')
    existing = await db.prepared_spell_lists.find_one(
        {'character_id': character_id, 'spell_slug': spell_slug}
    )
    if existing:
        return {'ok': True, 'already': True}
    await db.prepared_spell_lists.insert_one({
        'character_id': character_id,
        'spell_slug': spell_slug,
        'srd_version': '5.1',
        'added_at': _now(),
    })
    return {'ok': True}


@router.delete('/characters/{character_id}/prepared-spells/{spell_slug}')
async def remove_prepared(character_id: str, spell_slug: str, user: dict = Depends(current_user)):
    char = await db.characters.find_one({'id': character_id}, {'_id': 0})
    if not char:
        raise HTTPException(status_code=404, detail='Character not found')
    if char['owner_id'] != user['user_id']:
        member = await require_membership(char['campaign_id'], user['user_id'])
        if member['role'] != 'dm':
            raise HTTPException(status_code=403, detail='Not your character')
    await db.prepared_spell_lists.delete_one({'character_id': character_id, 'spell_slug': spell_slug})
    return {'ok': True}


# ---------- INVENTORY ----------
from models import InventoryItem, InventoryItemCreate  # noqa: E402


@router.get('/characters/{character_id}/inventory', response_model=List[InventoryItem])
async def list_inventory(character_id: str, user: dict = Depends(current_user)):
    char = await db.characters.find_one({'id': character_id}, {'_id': 0})
    if not char:
        raise HTTPException(status_code=404, detail='Character not found')
    await require_membership(char['campaign_id'], user['user_id'])
    items = await db.inventory_items.find({'character_id': character_id}, {'_id': 0}).to_list(1000)
    return [InventoryItem(**i) for i in items]


@router.post('/characters/{character_id}/inventory', response_model=InventoryItem)
async def add_inventory(
    character_id: str,
    payload: InventoryItemCreate,
    user: dict = Depends(current_user),
):
    char = await db.characters.find_one({'id': character_id}, {'_id': 0})
    if not char:
        raise HTTPException(status_code=404, detail='Character not found')
    if char['owner_id'] != user['user_id']:
        member = await require_membership(char['campaign_id'], user['user_id'])
        if member['role'] != 'dm':
            raise HTTPException(status_code=403, detail='Not your character')
    item = InventoryItem(
        character_id=character_id,
        source='manual',
        name=payload.name,
        description=payload.description,
        quantity=payload.quantity,
        equipped=payload.equipped,
        rarity=payload.rarity,
    )
    await db.inventory_items.insert_one(item.model_dump())
    return item


@router.put('/inventory/{item_id}/equip')
async def toggle_equip(item_id: str, equipped: bool, user: dict = Depends(current_user)):
    item = await db.inventory_items.find_one({'id': item_id}, {'_id': 0})
    if not item:
        raise HTTPException(status_code=404, detail='Item not found')
    char = await db.characters.find_one({'id': item['character_id']}, {'_id': 0})
    if char['owner_id'] != user['user_id']:
        member = await require_membership(char['campaign_id'], user['user_id'])
        if member['role'] != 'dm':
            raise HTTPException(status_code=403, detail='Not your inventory')
    await db.inventory_items.update_one({'id': item_id}, {'$set': {'equipped': equipped}})
    return {'ok': True}


@router.delete('/inventory/{item_id}')
async def delete_inventory(item_id: str, user: dict = Depends(current_user)):
    item = await db.inventory_items.find_one({'id': item_id}, {'_id': 0})
    if not item:
        raise HTTPException(status_code=404, detail='Item not found')
    char = await db.characters.find_one({'id': item['character_id']}, {'_id': 0})
    if char['owner_id'] != user['user_id']:
        member = await require_membership(char['campaign_id'], user['user_id'])
        if member['role'] != 'dm':
            raise HTTPException(status_code=403, detail='Not your inventory')
    await db.inventory_items.delete_one({'id': item_id})
    return {'ok': True}
