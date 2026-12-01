from typing import Annotated

import pytest
from alembic import command
from alembic.config import Config
from fastapi import Depends
from sqlalchemy import text
from sqlmodel import Session, SQLModel, create_engine
from src.config import settings
from src.auth import models as auth_models          # noqa: F401  (registers tables)
from src.applications import models as app_models   # noqa: F401  (registers tables)
SQLALCHEMY_DATABASE_URL =settings.test_database_url
engine = create_engine(SQLALCHEMY_DATABASE_URL)

# Tables are created and changed by Alembic migrations (see migrations/),
# not by SQLModel.metadata.create_all().

def get_session():
    with Session(engine) as session:
        yield session



SessionDep = Annotated[Session, Depends(get_session)]


@pytest.fixture(scope="session", autouse=True)
def migrate_test_db():
    # Runs once per test run: rebuild the test DB from the Alembic migrations.
    cfg = Config("alembic.ini")
    cfg.attributes["sqlalchemy.url"] = settings.test_database_url
    command.downgrade(cfg, "base")
    command.upgrade(cfg, "head")
    yield


@pytest.fixture(autouse=True)
def clean_tables():
    # Runs after every test: empty all tables, keep the schema.
    yield
    tables = ", ".join(f'"{t.name}"' for t in SQLModel.metadata.sorted_tables)
    with Session(engine) as session:
        session.exec(text(f"TRUNCATE {tables} RESTART IDENTITY CASCADE"))
        session.commit()