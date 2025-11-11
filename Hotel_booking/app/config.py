from pydantic import ConfigDict
from pydantic.v1 import BaseSettings, root_validator


class Settings(BaseSettings):
    DB_Host: str
    DB_Port: int
    DB_User: str
    DB_Password: str
    DB_Name: str

    @root_validator
    def get_database_url(cls, values):
        values[
            "Database_URL"] = f"postgresql+asyncpg://{values['DB_User']}:{values['DB_Password']}@{values['DB_Host']}:{values['DB_Port']}/{values['DB_Name']}"
        return values

    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 30  # 30 дней
    SECRET_KEY: str = "your-secret-key-change-in-production"  # Замените на случайную строку
    ALGORITHM: str = "HS256"

    class Config:
        env_file = "./.env"


settings = Settings()