from pydantic_settings import BaseSettings
from pydantic import Field


class Settings(BaseSettings):
    DATABASE_URL: str = "sqlite+aiosqlite:///./medical_ai_local.db"
    DATABASE_URL_SYNC: str = "sqlite:///./medical_ai_local.db"
    DEBUG: bool = False
    LOG_LEVEL: str = "INFO"
    API_HOST: str = "0.0.0.0"
    API_PORT: int = 8000
    SECRET_KEY: str = "secret"
    RATE_LIMIT_PER_MINUTE: int = 30
    GEMINI_API_KEY: str = ""
    MODEL_PATH: str = "models/model.pkl"
    LABEL_ENCODER_PATH: str = "models/label_encoder.pkl"
    FEATURE_COLUMNS_PATH: str = "models/feature_columns.pkl"

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()
