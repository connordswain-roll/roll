"""D&D 5e Session Companion - main FastAPI app."""
import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, APIRouter
from starlette.middleware.cors import CORSMiddleware

from config import settings
from db import client, init_indexes
from routers.auth_router import router as auth_router
from routers.campaigns_router import router as campaigns_router
from routers.characters_router import router as characters_router
from routers.combat_router import router as combat_router
from routers.loot_router import router as loot_router
from routers.npcs_router import router as npcs_router
from routers.srd_router import router as srd_router
from routers.ws_router import router as ws_router

logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(name)s %(message)s')
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_indexes()
    # Run seed if collections are empty
    try:
        from seed import seed_all
        await seed_all()
    except Exception as e:
        logger.error(f"Seed failed: {e}")
    yield
    client.close()


app = FastAPI(title='D&D 5e Session Companion', lifespan=lifespan)

# CORS
cors_origins = settings.CORS_ORIGINS.split(',') if settings.CORS_ORIGINS != '*' else ['*']
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=cors_origins,
    allow_methods=['*'],
    allow_headers=['*'],
)

# Health
api_health = APIRouter(prefix='/api')


@api_health.get('/')
async def root():
    return {'service': 'dnd-companion', 'status': 'ok'}


@api_health.get('/health')
async def health():
    return {'status': 'ok'}


app.include_router(api_health)
app.include_router(auth_router)
app.include_router(campaigns_router)
app.include_router(characters_router)
app.include_router(srd_router)
app.include_router(npcs_router)
app.include_router(combat_router)
app.include_router(loot_router)
app.include_router(ws_router)
