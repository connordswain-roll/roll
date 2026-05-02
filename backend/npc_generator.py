"""NPC stat block generator: deterministic stat construction + OpenAI personality/backstory."""
import json
import logging
from typing import Dict, Any

from openai import OpenAI

from config import settings

logger = logging.getLogger(__name__)

# Class hit dice average (rounded down for level >1 hp gain per 5e rules: avg of d6=4, d8=5, d10=6, d12=7)
CLASS_HIT_DICE = {
    'Barbarian': 12, 'Fighter': 10, 'Paladin': 10, 'Ranger': 10,
    'Bard': 8, 'Cleric': 8, 'Druid': 8, 'Monk': 8, 'Rogue': 8, 'Warlock': 8,
    'Wizard': 6, 'Sorcerer': 6,
    'Commoner': 8,
}

CASTER_CLASSES = {'Bard', 'Cleric', 'Druid', 'Sorcerer', 'Wizard'}
HALF_CASTERS = {'Paladin', 'Ranger'}
WARLOCK = {'Warlock'}

# Base ability score arrays by class (rough approximation for NPCs)
CLASS_ABILITY_PRIORITY = {
    'Fighter': ['str', 'con', 'dex', 'wis', 'cha', 'int'],
    'Barbarian': ['str', 'con', 'dex', 'wis', 'cha', 'int'],
    'Paladin': ['str', 'cha', 'con', 'wis', 'dex', 'int'],
    'Ranger': ['dex', 'wis', 'con', 'str', 'int', 'cha'],
    'Rogue': ['dex', 'cha', 'con', 'int', 'wis', 'str'],
    'Monk': ['dex', 'wis', 'con', 'str', 'int', 'cha'],
    'Bard': ['cha', 'dex', 'con', 'wis', 'int', 'str'],
    'Wizard': ['int', 'con', 'dex', 'wis', 'cha', 'str'],
    'Sorcerer': ['cha', 'con', 'dex', 'wis', 'int', 'str'],
    'Warlock': ['cha', 'con', 'dex', 'wis', 'int', 'str'],
    'Cleric': ['wis', 'con', 'str', 'cha', 'dex', 'int'],
    'Druid': ['wis', 'con', 'dex', 'int', 'cha', 'str'],
    'Commoner': ['con', 'str', 'wis', 'dex', 'cha', 'int'],
}

# Standard array distribution for NPCs by level
STANDARD_ARRAYS = {
    1: [15, 14, 13, 12, 10, 8],
    5: [16, 15, 14, 12, 10, 8],
    10: [18, 16, 14, 12, 12, 10],
    15: [20, 16, 16, 14, 12, 10],
    20: [20, 18, 16, 14, 12, 10],
}

# Race ability score increases (5e core)
RACE_BONUSES = {
    'Human': {'str': 1, 'dex': 1, 'con': 1, 'int': 1, 'wis': 1, 'cha': 1},
    'Half-Elf': {'cha': 2, 'dex': 1, 'con': 1},
    'Half-Orc': {'str': 2, 'con': 1},
    'Dwarf': {'con': 2, 'wis': 1},
    'Elf': {'dex': 2, 'int': 1},
    'Halfling': {'dex': 2, 'cha': 1},
    'Tiefling': {'cha': 2, 'int': 1},
    'Dragonborn': {'str': 2, 'cha': 1},
    'Gnome': {'int': 2, 'dex': 1},
}

RACE_SPEEDS = {
    'Dwarf': 25, 'Halfling': 25, 'Gnome': 25,
    'Human': 30, 'Elf': 30, 'Half-Elf': 30, 'Half-Orc': 30, 'Tiefling': 30, 'Dragonborn': 30,
}


def proficiency_bonus(level: int) -> int:
    return 2 + (level - 1) // 4


def ability_modifier(score: int) -> int:
    return (score - 10) // 2


def pick_array(level: int) -> list:
    """Choose appropriate ability array for level."""
    for tier in sorted(STANDARD_ARRAYS.keys(), reverse=True):
        if level >= tier:
            return STANDARD_ARRAYS[tier][:]
    return STANDARD_ARRAYS[1][:]


def build_abilities(char_class: str, race: str, level: int) -> Dict[str, int]:
    arr = pick_array(level)
    priority = CLASS_ABILITY_PRIORITY.get(char_class, ['str', 'con', 'dex', 'wis', 'cha', 'int'])
    abilities = dict(zip(priority, arr))
    # Apply race bonuses
    bonuses = RACE_BONUSES.get(race, {})
    for k, bonus in bonuses.items():
        abilities[k] = abilities.get(k, 10) + bonus
    # ASI at levels 4, 8, 12, 16, 19 — 2 points to primary
    asi_count = sum(1 for lvl in (4, 8, 12, 16, 19) if level >= lvl)
    primary = priority[0]
    abilities[primary] = min(20, abilities.get(primary, 10) + asi_count * 2)
    return abilities


def build_spell_slots(char_class: str, level: int) -> Dict[str, Dict[str, int]]:
    """Approximate full caster spell slot table."""
    if char_class in CASTER_CLASSES:
        # Full caster table (PHB)
        slots_by_level = {
            1: [2, 0, 0, 0, 0, 0, 0, 0, 0],
            2: [3, 0, 0, 0, 0, 0, 0, 0, 0],
            3: [4, 2, 0, 0, 0, 0, 0, 0, 0],
            4: [4, 3, 0, 0, 0, 0, 0, 0, 0],
            5: [4, 3, 2, 0, 0, 0, 0, 0, 0],
            6: [4, 3, 3, 0, 0, 0, 0, 0, 0],
            7: [4, 3, 3, 1, 0, 0, 0, 0, 0],
            8: [4, 3, 3, 2, 0, 0, 0, 0, 0],
            9: [4, 3, 3, 3, 1, 0, 0, 0, 0],
            10: [4, 3, 3, 3, 2, 0, 0, 0, 0],
            11: [4, 3, 3, 3, 2, 1, 0, 0, 0],
            12: [4, 3, 3, 3, 2, 1, 0, 0, 0],
            13: [4, 3, 3, 3, 2, 1, 1, 0, 0],
            14: [4, 3, 3, 3, 2, 1, 1, 0, 0],
            15: [4, 3, 3, 3, 2, 1, 1, 1, 0],
            16: [4, 3, 3, 3, 2, 1, 1, 1, 0],
            17: [4, 3, 3, 3, 2, 1, 1, 1, 1],
            18: [4, 3, 3, 3, 3, 1, 1, 1, 1],
            19: [4, 3, 3, 3, 3, 2, 1, 1, 1],
            20: [4, 3, 3, 3, 3, 2, 2, 1, 1],
        }
        slots = slots_by_level.get(level, slots_by_level[1])
    elif char_class in HALF_CASTERS:
        # Half-caster: spells start at level 2
        if level < 2:
            return {}
        # Approximate (level / 2 round up = effective caster level)
        eff = (level + 1) // 2
        full = build_spell_slots('Wizard', eff)
        return full
    elif char_class in WARLOCK:
        # Warlock has Pact Magic — different slot count
        if level >= 17:
            return {'level_5': {'current': 4, 'max': 4}}
        if level >= 11:
            return {'level_5': {'current': 3, 'max': 3}}
        if level >= 9:
            return {'level_5': {'current': 2, 'max': 2}}
        if level >= 7:
            return {'level_4': {'current': 2, 'max': 2}}
        if level >= 5:
            return {'level_3': {'current': 2, 'max': 2}}
        if level >= 3:
            return {'level_2': {'current': 2, 'max': 2}}
        if level >= 1:
            return {'level_1': {'current': 1 if level == 1 else 2, 'max': 1 if level == 1 else 2}}
        return {}
    else:
        return {}

    out: Dict[str, Dict[str, int]] = {}
    for i, n in enumerate(slots):
        if n > 0:
            out[f'level_{i+1}'] = {'current': n, 'max': n}
    return out


def build_stat_block(
    name: str,
    race: str,
    char_class: str,
    subclass: str,
    level: int,
    alignment: str,
) -> Dict[str, Any]:
    abilities = build_abilities(char_class, race, level)
    con_mod = ability_modifier(abilities.get('con', 10))
    hit_die = CLASS_HIT_DICE.get(char_class, 8)
    # HP: max at level 1 + average for subsequent levels + con mod each level
    avg_per_level = (hit_die // 2) + 1
    hp_max = hit_die + con_mod  # level 1
    if level > 1:
        hp_max += (level - 1) * (avg_per_level + con_mod)
    hp_max = max(1, hp_max)

    dex_mod = ability_modifier(abilities.get('dex', 10))
    # AC: assume light armor for dex classes, medium for tough
    if char_class in ('Wizard', 'Sorcerer'):
        ac = 10 + dex_mod
    elif char_class in ('Rogue', 'Bard', 'Ranger', 'Monk'):
        ac = 11 + dex_mod  # studded leather
    elif char_class in ('Cleric', 'Druid'):
        ac = 14 + min(2, dex_mod)  # chain shirt
    elif char_class in ('Fighter', 'Paladin'):
        ac = 18  # plate
    elif char_class == 'Barbarian':
        ac = 10 + dex_mod + ability_modifier(abilities.get('con', 10))  # unarmored defense
    else:
        ac = 10 + dex_mod

    speed = RACE_SPEEDS.get(race, 30)
    pb = proficiency_bonus(level)

    spell_slots = build_spell_slots(char_class, level)

    return {
        'name': name,
        'race': race,
        'char_class': char_class,
        'subclass': subclass,
        'level': level,
        'alignment': alignment,
        'abilities': abilities,
        'hp_max': hp_max,
        'hp_current': hp_max,
        'ac': ac,
        'speed': speed,
        'proficiency_bonus': pb,
        'spell_slots': spell_slots,
        'size': 'Medium',
    }


def _generate_random_name(race: str) -> str:
    """Lightweight name picker — used as fallback if AI doesn't return one."""
    import random
    pools = {
        'Human': ['Alaric', 'Briala', 'Cedric', 'Dara', 'Elyon', 'Fenra', 'Garrick', 'Helena'],
        'Elf': ['Aelwyn', 'Caelen', 'Eldon', 'Faela', 'Lirien', 'Theronil'],
        'Half-Elf': ['Maris', 'Tarian', 'Selwyn', 'Veylan'],
        'Dwarf': ['Bromm', 'Dorin', 'Hilda', 'Korvik', 'Thrain'],
        'Halfling': ['Pippin', 'Rosie', 'Tobin', 'Lily'],
        'Tiefling': ['Mordai', 'Akmenos', 'Lerissa', 'Chant', 'Sable'],
        'Half-Orc': ['Grom', 'Vrek', 'Korga', 'Mhar'],
        'Dragonborn': ['Arjhan', 'Kava', 'Rhogar', 'Sora'],
        'Gnome': ['Fibblestib', 'Jebeddo', 'Yondalla', 'Pip'],
    }
    return random.choice(pools.get(race, pools['Human']))


async def generate_personality(req_data: Dict[str, Any]) -> Dict[str, str]:
    """Call OpenAI for personality/backstory. Returns a dict with personality fields."""
    if not settings.OPENAI_API_KEY:
        return _fallback_personality(req_data)

    client = OpenAI(api_key=settings.OPENAI_API_KEY)
    schema_desc = (
        'Return JSON with fields: '
        'personality (1-2 sentences), '
        'ideal (one sentence about what they believe), '
        'bond (one sentence about what they care about), '
        'flaw (one sentence about a vice or weakness), '
        'mannerism (a noticeable physical or verbal tic), '
        'backstory (1-2 short paragraphs).'
    )
    prompt = (
        f'Generate a D&D 5e NPC personality for: '
        f'Race={req_data["race"]}, Class={req_data["char_class"]}, '
        f'Level={req_data["level"]}, Alignment={req_data["alignment"]}, '
        f'Role hint={req_data.get("role_hint", "none")}. '
        f'Name: {req_data.get("name", "(generate one)")}. '
        f'{schema_desc} Return ONLY valid JSON.'
    )
    try:
        resp = client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[
                {'role': 'system', 'content': 'You are a D&D 5e NPC writer. Always return valid JSON.'},
                {'role': 'user', 'content': prompt},
            ],
            response_format={'type': 'json_object'},
            temperature=0.95,
            max_tokens=600,
        )
        raw = resp.choices[0].message.content
        data = json.loads(raw)
        # Validate fields
        required = ['personality', 'ideal', 'bond', 'flaw', 'mannerism', 'backstory']
        for k in required:
            if k not in data or not isinstance(data[k], str) or not data[k].strip():
                data[k] = _fallback_personality(req_data)[k]
        return data
    except Exception as e:
        logger.error(f'OpenAI NPC gen failed: {e}')
        return _fallback_personality(req_data)


def _fallback_personality(req: Dict[str, Any]) -> Dict[str, str]:
    return {
        'personality': f'A {req["alignment"].lower()} {req["race"]} {req["char_class"]}, mostly keeps to themselves.',
        'ideal': 'Survival above all else.',
        'bond': 'Owes a debt to a former mentor.',
        'flaw': 'Distrusts authority.',
        'mannerism': 'Always rubs the back of their neck when nervous.',
        'backstory': f'Trained as a {req["char_class"]} from a young age, this {req["race"]} has wandered far. Their {req.get("role_hint", "current circumstance")} has shaped them deeply.',
    }
