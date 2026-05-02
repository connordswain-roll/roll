"""Application configuration loaded from environment variables."""
import os
from pathlib import Path
from dotenv import load_dotenv

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')


class Settings:
    MONGO_URL: str = os.environ['MONGO_URL']
    DB_NAME: str = os.environ['DB_NAME']
    JWT_SECRET: str = os.environ.get('JWT_SECRET', 'dev-secret')
    JWT_ALGORITHM: str = os.environ.get('JWT_ALGORITHM', 'HS256')
    JWT_EXP_HOURS: int = int(os.environ.get('JWT_EXP_HOURS', '168'))
    OPENAI_API_KEY: str = os.environ.get('OPENAI_API_KEY', '')
    OPENAI_MODEL: str = os.environ.get('OPENAI_MODEL', 'gpt-4o-mini')
    EMERGENT_AUTH_SESSION_URL: str = os.environ.get(
        'EMERGENT_AUTH_SESSION_URL',
        'https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data'
    )
    CORS_ORIGINS: str = os.environ.get('CORS_ORIGINS', '*')


settings = Settings()
