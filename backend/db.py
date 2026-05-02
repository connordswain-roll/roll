"""MongoDB Motor async client."""
from motor.motor_asyncio import AsyncIOMotorClient
from config import settings

client = AsyncIOMotorClient(settings.MONGO_URL)
db = client[settings.DB_NAME]


async def init_indexes():
    """Create indexes for fast queries."""
    await db.users.create_index('email', unique=True)
    await db.users.create_index('user_id', unique=True)
    await db.user_sessions.create_index('session_token', unique=True)
    await db.user_sessions.create_index('user_id')
    await db.campaigns.create_index('owner_id')
    await db.campaigns.create_index('invite_code', unique=True)
    await db.campaign_members.create_index([('campaign_id', 1), ('user_id', 1)], unique=True)
    await db.sessions.create_index('campaign_id')
    await db.characters.create_index([('owner_id', 1), ('campaign_id', 1)])
    await db.encounters.create_index('session_id')
    await db.combatants.create_index('encounter_id')
    await db.loot_items.create_index('session_id')
    await db.inventory_items.create_index('character_id')
    await db.spells_srd.create_index([('name', 'text'), ('description', 'text')])
    await db.spells_srd.create_index('slug', unique=True)
    await db.monsters_srd.create_index([('name', 'text')])
    await db.monsters_srd.create_index('slug', unique=True)
    await db.npcs_generated.create_index('campaign_id')
    await db.prepared_spell_lists.create_index('character_id')
