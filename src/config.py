from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # Read values from environment variables, falling back to the .env file.
    # Names are matched case-insensitively (DATABASE_URL -> database_url).
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # PostgreSQL container (only used by docker compose locally)
    postgres_db: str | None = None
    postgres_user: str | None = None
    postgres_password: str | None = None

    # Database connections
    database_url: str
    test_database_url: str | None = None  # only needed to run the tests

    # JWT
    secret_key: str
    access_token_expire_minutes: int


settings = Settings()
