"""SRD spells + monsters lookup."""
from typing import List, Optional

from fastapi import APIRouter, Depends, Query, HTTPException

from auth import current_user, optional_current_user
from db import db

router = APIRouter(prefix='/api', tags=['srd'])


# --------- SPELLS ---------
@router.get('/spells')
async def list_spells(
    q: Optional[str] = Query(None),
    char_class: Optional[str] = Query(None, alias='class'),
    level: Optional[int] = Query(None),
    school: Optional[str] = Query(None),
    concentration: Optional[bool] = Query(None),
    ritual: Optional[bool] = Query(None),
    user: Optional[dict] = Depends(optional_current_user),
    limit: int = Query(200, ge=1, le=500),
):
    filters = {}
    if q:
        filters['$or'] = [
            {'name': {'$regex': q, '$options': 'i'}},
            {'description': {'$regex': q, '$options': 'i'}},
        ]
    if char_class:
        filters['classes'] = {'$elemMatch': {'$regex': f'^{char_class}$', '$options': 'i'}}
    if level is not None:
        filters['level'] = level
    if school:
        filters['school'] = {'$regex': f'^{school}$', '$options': 'i'}
    if concentration is not None:
        filters['concentration'] = concentration
    if ritual is not None:
        filters['ritual'] = ritual
    spells = await db.spells_srd.find(filters, {'_id': 0}).sort([('level', 1), ('name', 1)]).to_list(limit)
    return spells


@router.get('/spells/{slug}')
async def get_spell(slug: str, user: Optional[dict] = Depends(optional_current_user)):
    spell = await db.spells_srd.find_one({'slug': slug}, {'_id': 0})
    if not spell:
        raise HTTPException(status_code=404, detail='Spell not found')
    return spell


# --------- MONSTERS ---------
@router.get('/monsters')
async def list_monsters(
    q: Optional[str] = Query(None),
    cr_min: Optional[float] = Query(None),
    cr_max: Optional[float] = Query(None),
    type_: Optional[str] = Query(None, alias='type'),
    size: Optional[str] = Query(None),
    user: Optional[dict] = Depends(optional_current_user),
    limit: int = Query(200, ge=1, le=500),
):
    filters = {}
    if q:
        filters['name'] = {'$regex': q, '$options': 'i'}
    if cr_min is not None or cr_max is not None:
        cr_filter = {}
        if cr_min is not None:
            cr_filter['$gte'] = cr_min
        if cr_max is not None:
            cr_filter['$lte'] = cr_max
        filters['challenge_rating'] = cr_filter
    if type_:
        filters['type'] = {'$regex': f'^{type_}$', '$options': 'i'}
    if size:
        filters['size'] = {'$regex': f'^{size}$', '$options': 'i'}
    monsters = await db.monsters_srd.find(filters, {'_id': 0}).sort([('challenge_rating', 1), ('name', 1)]).to_list(limit)
    return monsters


@router.get('/monsters/{slug}')
async def get_monster(slug: str, user: Optional[dict] = Depends(optional_current_user)):
    monster = await db.monsters_srd.find_one({'slug': slug}, {'_id': 0})
    if not monster:
        raise HTTPException(status_code=404, detail='Monster not found')
    return monster
