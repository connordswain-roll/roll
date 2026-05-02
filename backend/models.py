"""Pydantic models for the D&D 5e Session Companion.

All models use string `id` fields; never expose MongoDB's `_id`.
"""
from datetime import datetime, timezone
from typing import List, Optional, Dict, Any, Literal
import uuid

from pydantic import BaseModel, Field, EmailStr, ConfigDict


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _new_id() -> str:
    return str(uuid.uuid4())


# ============================ USER ============================
class User(BaseModel):
    model_config = ConfigDict(extra='ignore')
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    auth_provider: Literal['email', 'google'] = 'email'
    password_hash: Optional[str] = None
    default_role: Literal['dm', 'player', 'observer'] = 'player'
    created_at: str = Field(default_factory=_now_iso)


class UserPublic(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    default_role: str = 'player'


class RegisterPayload(BaseModel):
    email: EmailStr
    password: str = Field(min_length=4)
    name: str = Field(min_length=1)
    default_role: Literal['dm', 'player', 'observer'] = 'player'


class LoginPayload(BaseModel):
    email: EmailStr
    password: str


class GoogleAuthPayload(BaseModel):
    session_id: str


# ============================ CAMPAIGN ============================
class Campaign(BaseModel):
    model_config = ConfigDict(extra='ignore')
    id: str = Field(default_factory=_new_id)
    owner_id: str
    name: str
    description: str = ''
    srd_version: Literal['5.1', '5.2'] = '5.1'
    invite_code: str
    created_at: str = Field(default_factory=_now_iso)
    updated_at: str = Field(default_factory=_now_iso)


class CampaignCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    description: str = ''
    srd_version: Literal['5.1', '5.2'] = '5.1'


class CampaignMember(BaseModel):
    model_config = ConfigDict(extra='ignore')
    id: str = Field(default_factory=_new_id)
    campaign_id: str
    user_id: str
    role: Literal['dm', 'player', 'observer'] = 'player'
    joined_at: str = Field(default_factory=_now_iso)


class JoinPayload(BaseModel):
    invite_code: str
    role: Literal['player', 'observer'] = 'player'


class MemberRoleUpdate(BaseModel):
    role: Literal['dm', 'player', 'observer']


# ============================ SESSION ============================
class Session(BaseModel):
    model_config = ConfigDict(extra='ignore')
    id: str = Field(default_factory=_new_id)
    campaign_id: str
    session_number: int
    title: str
    status: Literal['planning', 'active', 'completed'] = 'planning'
    pinned_monster_slugs: List[str] = []
    pinned_npc_ids: List[str] = []
    started_at: Optional[str] = None
    ended_at: Optional[str] = None
    created_at: str = Field(default_factory=_now_iso)
    updated_at: str = Field(default_factory=_now_iso)


class SessionCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)


class SessionStatusUpdate(BaseModel):
    status: Literal['planning', 'active', 'completed']


class SessionPinUpdate(BaseModel):
    pinned_monster_slugs: List[str]
    pinned_npc_ids: List[str]


# ============================ CHARACTER ============================
class Abilities(BaseModel):
    str_score: int = 10
    dex: int = 10
    con: int = 10
    int_score: int = 10
    wis: int = 10
    cha: int = 10


class SpellSlots(BaseModel):
    """Tracks current/max for each spell level 1-9."""
    level_1: Dict[str, int] = Field(default_factory=lambda: {'current': 0, 'max': 0})
    level_2: Dict[str, int] = Field(default_factory=lambda: {'current': 0, 'max': 0})
    level_3: Dict[str, int] = Field(default_factory=lambda: {'current': 0, 'max': 0})
    level_4: Dict[str, int] = Field(default_factory=lambda: {'current': 0, 'max': 0})
    level_5: Dict[str, int] = Field(default_factory=lambda: {'current': 0, 'max': 0})
    level_6: Dict[str, int] = Field(default_factory=lambda: {'current': 0, 'max': 0})
    level_7: Dict[str, int] = Field(default_factory=lambda: {'current': 0, 'max': 0})
    level_8: Dict[str, int] = Field(default_factory=lambda: {'current': 0, 'max': 0})
    level_9: Dict[str, int] = Field(default_factory=lambda: {'current': 0, 'max': 0})


class Character(BaseModel):
    model_config = ConfigDict(extra='ignore')
    id: str = Field(default_factory=_new_id)
    owner_id: str
    campaign_id: str
    name: str
    race: str = 'Human'
    char_class: str = 'Fighter'
    subclass: str = ''
    level: int = 1
    alignment: str = 'True Neutral'
    abilities: Dict[str, int] = Field(default_factory=lambda: {
        'str': 10, 'dex': 10, 'con': 10, 'int': 10, 'wis': 10, 'cha': 10
    })
    hp_current: int = 10
    hp_max: int = 10
    temp_hp: int = 0
    ac: int = 10
    speed: int = 30
    proficiency_bonus: int = 2
    conditions: List[str] = []
    concentration_spell: Optional[str] = None
    spell_slots: Dict[str, Dict[str, int]] = Field(default_factory=dict)
    death_saves: Dict[str, int] = Field(default_factory=lambda: {'successes': 0, 'failures': 0})
    notes: str = ''
    created_at: str = Field(default_factory=_now_iso)
    updated_at: str = Field(default_factory=_now_iso)


class CharacterCreate(BaseModel):
    campaign_id: str
    name: str = Field(min_length=1)
    race: str = 'Human'
    char_class: str = 'Fighter'
    subclass: str = ''
    level: int = Field(ge=1, le=20, default=1)
    alignment: str = 'True Neutral'
    abilities: Optional[Dict[str, int]] = None
    hp_max: int = 10
    ac: int = 10
    speed: int = 30
    spell_slots: Optional[Dict[str, Dict[str, int]]] = None


class CharacterUpdate(BaseModel):
    name: Optional[str] = None
    race: Optional[str] = None
    char_class: Optional[str] = None
    subclass: Optional[str] = None
    level: Optional[int] = None
    alignment: Optional[str] = None
    abilities: Optional[Dict[str, int]] = None
    hp_current: Optional[int] = None
    hp_max: Optional[int] = None
    temp_hp: Optional[int] = None
    ac: Optional[int] = None
    speed: Optional[int] = None
    proficiency_bonus: Optional[int] = None
    conditions: Optional[List[str]] = None
    concentration_spell: Optional[str] = None
    spell_slots: Optional[Dict[str, Dict[str, int]]] = None
    death_saves: Optional[Dict[str, int]] = None
    notes: Optional[str] = None


# ============================ SPELLS / MONSTERS / NPC ============================
class PreparedSpellEntry(BaseModel):
    model_config = ConfigDict(extra='ignore')
    id: str = Field(default_factory=_new_id)
    character_id: str
    spell_slug: str
    srd_version: str = '5.1'
    added_at: str = Field(default_factory=_now_iso)


class NPCGenerationRequest(BaseModel):
    campaign_id: str
    race: str = 'Human'
    char_class: str = 'Commoner'
    subclass: str = ''
    level: int = Field(ge=1, le=20, default=1)
    alignment: str = 'True Neutral'
    name: Optional[str] = None
    role_hint: str = 'wandering villager'


# ============================ ENCOUNTER / COMBATANT ============================
class Encounter(BaseModel):
    model_config = ConfigDict(extra='ignore')
    id: str = Field(default_factory=_new_id)
    session_id: str
    name: str
    status: Literal['planned', 'active', 'completed'] = 'planned'
    round_number: int = 1
    current_turn_index: int = 0
    surprise_round: bool = False
    lair_action_active: bool = False
    log: List[Dict[str, Any]] = []
    created_at: str = Field(default_factory=_now_iso)
    updated_at: str = Field(default_factory=_now_iso)


class EncounterCreate(BaseModel):
    name: str = Field(min_length=1)
    surprise_round: bool = False
    lair_action_active: bool = False


class Combatant(BaseModel):
    model_config = ConfigDict(extra='ignore')
    id: str = Field(default_factory=_new_id)
    encounter_id: str
    name: str
    type: Literal['pc', 'monster', 'npc'] = 'monster'
    source_id: Optional[str] = None  # character_id, monster_slug, or npc_id
    initiative: int = 0
    dex_tiebreaker: int = 0
    hp_current: int = 1
    hp_max: int = 1
    temp_hp: int = 0
    ac: int = 10
    conditions: List[str] = []
    concentration_spell: Optional[str] = None
    is_legendary: bool = False
    legendary_actions_remaining: int = 0
    legendary_actions_max: int = 0
    death_saves: Dict[str, int] = Field(default_factory=lambda: {'successes': 0, 'failures': 0})
    is_dead: bool = False
    is_unconscious: bool = False
    hidden_hp: bool = False  # if true, players see Bloodied/Wounded/Healthy
    notes: str = ''
    sort_order: int = 0
    created_at: str = Field(default_factory=_now_iso)


class CombatantCreate(BaseModel):
    name: str
    type: Literal['pc', 'monster', 'npc'] = 'monster'
    source_id: Optional[str] = None
    initiative: int = 0
    dex_tiebreaker: int = 0
    hp_max: int = 1
    ac: int = 10
    is_legendary: bool = False
    legendary_actions_max: int = 0
    hidden_hp: bool = False
    count: int = 1  # for adding multiple copies, e.g. 5 goblins


class CombatantUpdate(BaseModel):
    name: Optional[str] = None
    initiative: Optional[int] = None
    dex_tiebreaker: Optional[int] = None
    hp_current: Optional[int] = None
    hp_max: Optional[int] = None
    temp_hp: Optional[int] = None
    ac: Optional[int] = None
    conditions: Optional[List[str]] = None
    concentration_spell: Optional[str] = None
    legendary_actions_remaining: Optional[int] = None
    death_saves: Optional[Dict[str, int]] = None
    is_dead: Optional[bool] = None
    is_unconscious: Optional[bool] = None
    hidden_hp: Optional[bool] = None
    notes: Optional[str] = None


class HpChange(BaseModel):
    delta: int  # negative=damage, positive=heal
    damage_type: Optional[str] = None  # for resistances metadata


class DeathSaveRoll(BaseModel):
    roll: int = Field(ge=1, le=20)


# ============================ LOOT / INVENTORY ============================
class LootItem(BaseModel):
    model_config = ConfigDict(extra='ignore')
    id: str = Field(default_factory=_new_id)
    session_id: str
    name: str
    description: str = ''
    quantity: int = 1
    rarity: Literal['common', 'uncommon', 'rare', 'very_rare', 'legendary', 'artifact'] = 'common'
    claimed_by_character_id: Optional[str] = None
    claimed_by_user_id: Optional[str] = None
    claimed_at: Optional[str] = None
    added_by_user_id: str
    created_at: str = Field(default_factory=_now_iso)


class LootCreate(BaseModel):
    name: str
    description: str = ''
    quantity: int = 1
    rarity: Literal['common', 'uncommon', 'rare', 'very_rare', 'legendary', 'artifact'] = 'common'


class LootClaimPayload(BaseModel):
    character_id: str


class InventoryItem(BaseModel):
    model_config = ConfigDict(extra='ignore')
    id: str = Field(default_factory=_new_id)
    character_id: str
    source: Literal['loot', 'manual'] = 'manual'
    source_loot_id: Optional[str] = None
    name: str
    description: str = ''
    quantity: int = 1
    equipped: bool = False
    rarity: str = 'common'
    created_at: str = Field(default_factory=_now_iso)


class InventoryItemCreate(BaseModel):
    name: str
    description: str = ''
    quantity: int = 1
    equipped: bool = False
    rarity: str = 'common'
