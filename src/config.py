from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # Read values from environment variables, falling back to the .env file.
    # Names are matched case-insensitively (DATABASE_URL -> database_url).
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # PostgreSQL container
    postgres_db: str
    postgres_user: str
    postgres_password: str

    # Database connections
    database_url: str
    test_database_url: str

    # JWT
    secret_key: str
    access_token_expire_minutes: int


settings = Settings()
