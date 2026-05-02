"""Seed SRD data (monsters + spells) and dev test users.

Fetches from open5e API on first run; falls back to hardcoded minimal data on error.
"""
import asyncio
import logging
import os
from datetime import datetime, timezone
from typing import List

import httpx

from auth import hash_password, new_user_id
from db import db

logger = logging.getLogger(__name__)


# ----- Test Users (Dev Bypass) -----
TEST_USERS = [
    {'email': 'dm@test.com', 'password': 'test1234', 'name': 'Test DM', 'role': 'dm'},
    {'email': 'player@test.com', 'password': 'test1234', 'name': 'Test Player', 'role': 'player'},
    {'email': 'observer@test.com', 'password': 'test1234', 'name': 'Test Observer', 'role': 'observer'},
]


async def seed_test_users():
    for u in TEST_USERS:
        existing = await db.users.find_one({'email': u['email']})
        if existing:
            continue
        await db.users.insert_one({
            'user_id': new_user_id(),
            'email': u['email'],
            'name': u['name'],
            'auth_provider': 'email',
            'password_hash': hash_password(u['password']),
            'default_role': u['role'],
            'created_at': datetime.now(timezone.utc).isoformat(),
        })
        logger.info(f"Seeded test user: {u['email']}")


# ----- SPELLS via open5e -----
async def seed_spells():
    count = await db.spells_srd.count_documents({})
    if count > 0:
        logger.info(f"Spells already seeded ({count}); skipping.")
        return

    spells: List[dict] = []
    try:
        async with httpx.AsyncClient(timeout=30) as http:
            url = 'https://api.open5e.com/v1/spells/?limit=500&document__slug=wotc-srd'
            while url:
                r = await http.get(url)
                if r.status_code != 200:
                    break
                data = r.json()
                for s in data.get('results', []):
                    spells.append({
                        'slug': s['slug'],
                        'name': s['name'],
                        'level': int(s.get('level_int', s.get('level', 0))) if str(s.get('level_int', s.get('level', 0))).lstrip('-').isdigit() else 0,
                        'school': s.get('school', ''),
                        'casting_time': s.get('casting_time', ''),
                        'range': s.get('range', ''),
                        'components': s.get('components', ''),
                        'material': s.get('material', ''),
                        'duration': s.get('duration', ''),
                        'concentration': s.get('concentration', '').lower() in ('yes', 'true') if isinstance(s.get('concentration'), str) else bool(s.get('concentration', False)),
                        'ritual': s.get('ritual', '').lower() in ('yes', 'true') if isinstance(s.get('ritual'), str) else bool(s.get('ritual', False)),
                        'description': s.get('desc', ''),
                        'higher_levels': s.get('higher_level', ''),
                        'classes': [c.strip() for c in (s.get('dnd_class', '') or '').split(',') if c.strip()],
                        'srd_version': '5.1',
                    })
                url = data.get('next')
        if spells:
            await db.spells_srd.insert_many(spells)
            logger.info(f"Seeded {len(spells)} spells from open5e.")
            return
    except Exception as e:
        logger.warning(f"open5e spells fetch failed: {e}; using fallback")

    # Fallback minimal spells
    spells = _fallback_spells()
    if spells:
        await db.spells_srd.insert_many(spells)
        logger.info(f"Seeded {len(spells)} fallback spells.")


# ----- MONSTERS via open5e -----
async def seed_monsters():
    count = await db.monsters_srd.count_documents({})
    if count > 0:
        logger.info(f"Monsters already seeded ({count}); skipping.")
        return

    monsters: List[dict] = []
    try:
        async with httpx.AsyncClient(timeout=30) as http:
            url = 'https://api.open5e.com/v1/monsters/?limit=500&document__slug=wotc-srd'
            while url:
                r = await http.get(url)
                if r.status_code != 200:
                    break
                data = r.json()
                for m in data.get('results', []):
                    cr = m.get('challenge_rating', '0')
                    try:
                        if isinstance(cr, str) and '/' in cr:
                            num, den = cr.split('/')
                            cr_num = float(num) / float(den)
                        else:
                            cr_num = float(cr)
                    except Exception:
                        cr_num = 0.0
                    monsters.append({
                        'slug': m['slug'],
                        'name': m['name'],
                        'size': m.get('size', 'Medium'),
                        'type': m.get('type', ''),
                        'subtype': m.get('subtype', ''),
                        'alignment': m.get('alignment', ''),
                        'armor_class': m.get('armor_class', 10),
                        'armor_desc': m.get('armor_desc', ''),
                        'hit_points': m.get('hit_points', 1),
                        'hit_dice': m.get('hit_dice', ''),
                        'speed': m.get('speed', {}),
                        'strength': m.get('strength', 10),
                        'dexterity': m.get('dexterity', 10),
                        'constitution': m.get('constitution', 10),
                        'intelligence': m.get('intelligence', 10),
                        'wisdom': m.get('wisdom', 10),
                        'charisma': m.get('charisma', 10),
                        'damage_resistances': m.get('damage_resistances', ''),
                        'damage_immunities': m.get('damage_immunities', ''),
                        'damage_vulnerabilities': m.get('damage_vulnerabilities', ''),
                        'condition_immunities': m.get('condition_immunities', ''),
                        'senses': m.get('senses', ''),
                        'languages': m.get('languages', ''),
                        'challenge_rating': cr_num,
                        'cr_display': cr if isinstance(cr, str) else str(cr),
                        'special_abilities': m.get('special_abilities', []) or [],
                        'actions': m.get('actions', []) or [],
                        'reactions': m.get('reactions', []) or [],
                        'legendary_desc': m.get('legendary_desc', ''),
                        'legendary_actions': m.get('legendary_actions', []) or [],
                        'srd_version': '5.1',
                    })
                url = data.get('next')
        if monsters:
            # Insert in batches to avoid huge single insert
            BATCH = 200
            for i in range(0, len(monsters), BATCH):
                await db.monsters_srd.insert_many(monsters[i:i+BATCH])
            logger.info(f"Seeded {len(monsters)} monsters from open5e.")
            return
    except Exception as e:
        logger.warning(f"open5e monsters fetch failed: {e}; using fallback")

    monsters = _fallback_monsters()
    if monsters:
        await db.monsters_srd.insert_many(monsters)
        logger.info(f"Seeded {len(monsters)} fallback monsters.")


def _fallback_spells():
    """Minimal hardcoded spell set if open5e is unreachable."""
    return [
        {'slug': 'fire-bolt', 'name': 'Fire Bolt', 'level': 0, 'school': 'Evocation',
         'casting_time': '1 action', 'range': '120 feet', 'components': 'V, S', 'material': '',
         'duration': 'Instantaneous', 'concentration': False, 'ritual': False,
         'description': 'You hurl a mote of fire at a creature or object within range. Make a ranged spell attack against the target. On a hit, the target takes 1d10 fire damage. A flammable object hit by this spell ignites if it isn\u2019t being worn or carried.',
         'higher_levels': 'This spell\u2019s damage increases by 1d10 when you reach 5th level (2d10), 11th level (3d10), and 17th level (4d10).',
         'classes': ['Sorcerer', 'Wizard'], 'srd_version': '5.1'},
        {'slug': 'magic-missile', 'name': 'Magic Missile', 'level': 1, 'school': 'Evocation',
         'casting_time': '1 action', 'range': '120 feet', 'components': 'V, S', 'material': '',
         'duration': 'Instantaneous', 'concentration': False, 'ritual': False,
         'description': 'You create three glowing darts of magical force. Each dart hits a creature of your choice that you can see within range. A dart deals 1d4 + 1 force damage to its target.',
         'higher_levels': 'When you cast this spell using a spell slot of 2nd level or higher, the spell creates one more dart for each slot level above 1st.',
         'classes': ['Sorcerer', 'Wizard'], 'srd_version': '5.1'},
        {'slug': 'cure-wounds', 'name': 'Cure Wounds', 'level': 1, 'school': 'Evocation',
         'casting_time': '1 action', 'range': 'Touch', 'components': 'V, S', 'material': '',
         'duration': 'Instantaneous', 'concentration': False, 'ritual': False,
         'description': 'A creature you touch regains a number of hit points equal to 1d8 + your spellcasting ability modifier. This spell has no effect on undead or constructs.',
         'higher_levels': 'When you cast this spell using a spell slot of 2nd level or higher, the healing increases by 1d8 for each slot level above 1st.',
         'classes': ['Bard', 'Cleric', 'Druid', 'Paladin', 'Ranger'], 'srd_version': '5.1'},
        {'slug': 'fireball', 'name': 'Fireball', 'level': 3, 'school': 'Evocation',
         'casting_time': '1 action', 'range': '150 feet', 'components': 'V, S, M', 'material': 'A tiny ball of bat guano and sulfur',
         'duration': 'Instantaneous', 'concentration': False, 'ritual': False,
         'description': 'A bright streak flashes from your pointing finger to a point you choose within range and then blossoms with a low roar into an explosion of flame. Each creature in a 20-foot-radius sphere centered on that point must make a Dexterity saving throw. A target takes 8d6 fire damage on a failed save, or half as much damage on a successful one.',
         'higher_levels': 'When you cast this spell using a spell slot of 4th level or higher, the damage increases by 1d6 for each slot level above 3rd.',
         'classes': ['Sorcerer', 'Wizard'], 'srd_version': '5.1'},
    ]


def _fallback_monsters():
    """Minimal hardcoded monster set if open5e is unreachable."""
    return [
        {'slug': 'goblin', 'name': 'Goblin', 'size': 'Small', 'type': 'humanoid', 'subtype': 'goblinoid',
         'alignment': 'neutral evil', 'armor_class': 15, 'armor_desc': 'leather armor, shield',
         'hit_points': 7, 'hit_dice': '2d6',
         'speed': {'walk': 30}, 'strength': 8, 'dexterity': 14, 'constitution': 10,
         'intelligence': 10, 'wisdom': 8, 'charisma': 8,
         'damage_resistances': '', 'damage_immunities': '', 'damage_vulnerabilities': '',
         'condition_immunities': '', 'senses': 'darkvision 60 ft., passive Perception 9',
         'languages': 'Common, Goblin', 'challenge_rating': 0.25, 'cr_display': '1/4',
         'special_abilities': [{'name': 'Nimble Escape',
                                'desc': 'The goblin can take the Disengage or Hide action as a bonus action on each of its turns.'}],
         'actions': [{'name': 'Scimitar', 'desc': 'Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 5 (1d6 + 2) slashing damage.'}],
         'reactions': [], 'legendary_desc': '', 'legendary_actions': [], 'srd_version': '5.1'},
        {'slug': 'orc', 'name': 'Orc', 'size': 'Medium', 'type': 'humanoid', 'subtype': 'orc',
         'alignment': 'chaotic evil', 'armor_class': 13, 'armor_desc': 'hide armor',
         'hit_points': 15, 'hit_dice': '2d8 + 6',
         'speed': {'walk': 30}, 'strength': 16, 'dexterity': 12, 'constitution': 16,
         'intelligence': 7, 'wisdom': 11, 'charisma': 10,
         'damage_resistances': '', 'damage_immunities': '', 'damage_vulnerabilities': '',
         'condition_immunities': '', 'senses': 'darkvision 60 ft., passive Perception 10',
         'languages': 'Common, Orc', 'challenge_rating': 0.5, 'cr_display': '1/2',
         'special_abilities': [{'name': 'Aggressive', 'desc': 'As a bonus action, the orc can move up to its speed toward a hostile creature it can see.'}],
         'actions': [{'name': 'Greataxe', 'desc': 'Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 9 (1d12 + 3) slashing damage.'}],
         'reactions': [], 'legendary_desc': '', 'legendary_actions': [], 'srd_version': '5.1'},
        {'slug': 'ogre', 'name': 'Ogre', 'size': 'Large', 'type': 'giant', 'subtype': '',
         'alignment': 'chaotic evil', 'armor_class': 11, 'armor_desc': 'hide armor',
         'hit_points': 59, 'hit_dice': '7d10 + 21',
         'speed': {'walk': 40}, 'strength': 19, 'dexterity': 8, 'constitution': 16,
         'intelligence': 5, 'wisdom': 7, 'charisma': 7,
         'damage_resistances': '', 'damage_immunities': '', 'damage_vulnerabilities': '',
         'condition_immunities': '', 'senses': 'darkvision 60 ft., passive Perception 8',
         'languages': 'Common, Giant', 'challenge_rating': 2.0, 'cr_display': '2',
         'special_abilities': [],
         'actions': [{'name': 'Greatclub', 'desc': 'Melee Weapon Attack: +6 to hit, reach 5 ft., one target. Hit: 13 (2d8 + 4) bludgeoning damage.'}],
         'reactions': [], 'legendary_desc': '', 'legendary_actions': [], 'srd_version': '5.1'},
    ]


async def seed_all():
    await seed_test_users()
    # Run spells + monsters in parallel
    await asyncio.gather(seed_spells(), seed_monsters())


if __name__ == '__main__':
    asyncio.run(seed_all())
