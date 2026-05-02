"""Campaigns + sessions + members."""
import secrets
from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException

from auth import current_user, get_membership, require_membership
from db import db
from models import (
    Campaign,
    CampaignCreate,
    CampaignMember,
    JoinPayload,
    MemberRoleUpdate,
    Session as SessionModel,
    SessionCreate,
    SessionPinUpdate,
    SessionStatusUpdate,
)

router = APIRouter(prefix='/api', tags=['campaigns'])


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _gen_invite_code() -> str:
    return secrets.token_hex(4).upper()


@router.get('/campaigns', response_model=List[Campaign])
async def list_campaigns(user: dict = Depends(current_user)):
    members = await db.campaign_members.find({'user_id': user['user_id']}, {'_id': 0}).to_list(1000)
    cids = [m['campaign_id'] for m in members]
    if not cids:
        return []
    camps = await db.campaigns.find({'id': {'$in': cids}}, {'_id': 0}).to_list(1000)
    return [Campaign(**c) for c in camps]


@router.post('/campaigns', response_model=Campaign)
async def create_campaign(payload: CampaignCreate, user: dict = Depends(current_user)):
    invite = _gen_invite_code()
    while await db.campaigns.find_one({'invite_code': invite}):
        invite = _gen_invite_code()
    camp = Campaign(
        owner_id=user['user_id'],
        name=payload.name,
        description=payload.description,
        srd_version=payload.srd_version,
        invite_code=invite,
    )
    await db.campaigns.insert_one(camp.model_dump())
    member = CampaignMember(campaign_id=camp.id, user_id=user['user_id'], role='dm')
    await db.campaign_members.insert_one(member.model_dump())
    return camp


@router.get('/campaigns/{campaign_id}', response_model=Campaign)
async def get_campaign(campaign_id: str, user: dict = Depends(current_user)):
    await require_membership(campaign_id, user['user_id'])
    camp = await db.campaigns.find_one({'id': campaign_id}, {'_id': 0})
    if not camp:
        raise HTTPException(status_code=404, detail='Not found')
    return Campaign(**camp)


@router.delete('/campaigns/{campaign_id}')
async def delete_campaign(campaign_id: str, user: dict = Depends(current_user)):
    await require_membership(campaign_id, user['user_id'], allowed_roles=['dm'])
    await db.campaigns.delete_one({'id': campaign_id})
    await db.campaign_members.delete_many({'campaign_id': campaign_id})
    sess = await db.sessions.find({'campaign_id': campaign_id}, {'id': 1, '_id': 0}).to_list(1000)
    for s in sess:
        sid = s['id']
        await db.encounters.delete_many({'session_id': sid})
        await db.loot_items.delete_many({'session_id': sid})
    await db.sessions.delete_many({'campaign_id': campaign_id})
    await db.characters.delete_many({'campaign_id': campaign_id})
    await db.npcs_generated.delete_many({'campaign_id': campaign_id})
    return {'ok': True}


@router.post('/campaigns/join')
async def join_campaign(payload: JoinPayload, user: dict = Depends(current_user)):
    camp = await db.campaigns.find_one({'invite_code': payload.invite_code.upper()}, {'_id': 0})
    if not camp:
        raise HTTPException(status_code=404, detail='Invalid invite code')
    existing = await get_membership(camp['id'], user['user_id'])
    if existing:
        return {'ok': True, 'campaign_id': camp['id'], 'already_member': True, 'role': existing['role']}
    member = CampaignMember(campaign_id=camp['id'], user_id=user['user_id'], role=payload.role)
    await db.campaign_members.insert_one(member.model_dump())
    return {'ok': True, 'campaign_id': camp['id'], 'role': member.role}


@router.get('/campaigns/{campaign_id}/members')
async def list_members(campaign_id: str, user: dict = Depends(current_user)):
    await require_membership(campaign_id, user['user_id'])
    members = await db.campaign_members.find({'campaign_id': campaign_id}, {'_id': 0}).to_list(1000)
    user_ids = [m['user_id'] for m in members]
    users_q = await db.users.find({'user_id': {'$in': user_ids}}, {'_id': 0, 'password_hash': 0}).to_list(1000)
    user_map = {u['user_id']: u for u in users_q}
    out = []
    for m in members:
        u = user_map.get(m['user_id'], {})
        out.append({
            'user_id': m['user_id'],
            'role': m['role'],
            'joined_at': m['joined_at'],
            'name': u.get('name', 'Unknown'),
            'email': u.get('email', ''),
            'picture': u.get('picture'),
        })
    return out


@router.put('/campaigns/{campaign_id}/members/{user_id}/role')
async def update_member_role(
    campaign_id: str,
    user_id: str,
    payload: MemberRoleUpdate,
    user: dict = Depends(current_user),
):
    await require_membership(campaign_id, user['user_id'], allowed_roles=['dm'])
    res = await db.campaign_members.update_one(
        {'campaign_id': campaign_id, 'user_id': user_id},
        {'$set': {'role': payload.role}},
    )
    if not res.matched_count:
        raise HTTPException(status_code=404, detail='Member not found')
    return {'ok': True}


@router.delete('/campaigns/{campaign_id}/members/{user_id}')
async def remove_member(campaign_id: str, user_id: str, user: dict = Depends(current_user)):
    await require_membership(campaign_id, user['user_id'], allowed_roles=['dm'])
    if user_id == user['user_id']:
        raise HTTPException(status_code=400, detail='DM cannot remove themselves')
    await db.campaign_members.delete_one({'campaign_id': campaign_id, 'user_id': user_id})
    return {'ok': True}


# ---------- SESSIONS ----------
@router.get('/campaigns/{campaign_id}/sessions', response_model=List[SessionModel])
async def list_sessions(campaign_id: str, user: dict = Depends(current_user)):
    await require_membership(campaign_id, user['user_id'])
    sess = await db.sessions.find({'campaign_id': campaign_id}, {'_id': 0}).sort('session_number', 1).to_list(1000)
    return [SessionModel(**s) for s in sess]


@router.post('/campaigns/{campaign_id}/sessions', response_model=SessionModel)
async def create_session(campaign_id: str, payload: SessionCreate, user: dict = Depends(current_user)):
    await require_membership(campaign_id, user['user_id'], allowed_roles=['dm'])
    count = await db.sessions.count_documents({'campaign_id': campaign_id})
    sess = SessionModel(
        campaign_id=campaign_id,
        session_number=count + 1,
        title=payload.title,
    )
    await db.sessions.insert_one(sess.model_dump())
    return sess


@router.get('/sessions/{session_id}', response_model=SessionModel)
async def get_session(session_id: str, user: dict = Depends(current_user)):
    sess = await db.sessions.find_one({'id': session_id}, {'_id': 0})
    if not sess:
        raise HTTPException(status_code=404, detail='Session not found')
    await require_membership(sess['campaign_id'], user['user_id'])
    return SessionModel(**sess)


@router.put('/sessions/{session_id}/status')
async def update_session_status(
    session_id: str,
    payload: SessionStatusUpdate,
    user: dict = Depends(current_user),
):
    sess = await db.sessions.find_one({'id': session_id}, {'_id': 0})
    if not sess:
        raise HTTPException(status_code=404, detail='Session not found')
    await require_membership(sess['campaign_id'], user['user_id'], allowed_roles=['dm'])
    update = {'status': payload.status, 'updated_at': _now()}
    if payload.status == 'active' and not sess.get('started_at'):
        update['started_at'] = _now()
    if payload.status == 'completed' and not sess.get('ended_at'):
        update['ended_at'] = _now()
    await db.sessions.update_one({'id': session_id}, {'$set': update})
    return {'ok': True}


@router.put('/sessions/{session_id}/pinned')
async def update_pinned(
    session_id: str,
    payload: SessionPinUpdate,
    user: dict = Depends(current_user),
):
    sess = await db.sessions.find_one({'id': session_id}, {'_id': 0})
    if not sess:
        raise HTTPException(status_code=404, detail='Session not found')
    await require_membership(sess['campaign_id'], user['user_id'], allowed_roles=['dm'])
    # Cap at 8 pinned monsters/npcs combined
    total_pinned = len(payload.pinned_monster_slugs) + len(payload.pinned_npc_ids)
    if total_pinned > 16:
        raise HTTPException(status_code=400, detail='Max 16 pinned items per session')
    await db.sessions.update_one(
        {'id': session_id},
        {'$set': {
            'pinned_monster_slugs': payload.pinned_monster_slugs,
            'pinned_npc_ids': payload.pinned_npc_ids,
            'updated_at': _now(),
        }}
    )
    return {'ok': True}
