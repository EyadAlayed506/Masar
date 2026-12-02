from typing import Annotated

import pytest
from alembic import command
from alembic.config import Config
from fastapi import Depends
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlmodel import Session, SQLModel, create_engine
from src.config import settings
from src.auth import models as auth_models          # noqa: F401  (registers tables)
from src.applications import models as app_models   # noqa: F401  (registers tables)
from src import database
from src.main import app
SQLALCHEMY_DATABASE_URL =settings.test_database_url
engine = create_engine(SQLALCHEMY_DATABASE_URL)

# Tables are created and changed by Alembic migrations (see migrations/),
# not by SQLModel.metadata.create_all().

def get_session():
    with Session(engine) as session:
        yield session



SessionDep = Annotated[Session, Depends(get_session)]

# Make every endpoint use the test database session instead of the real one.
app.dependency_overrides[database.get_session] = get_session


@pytest.fixture
def client():
    # A fake HTTP client that calls the app directly (no server needed).
    with TestClient(app) as c:
        yield c

#after each pytest
@pytest.fixture(scope="session", autouse=True)
def migrate_test_db():
    # Runs once per test run: rebuild the test DB from the Alembic migrations.
    cfg = Config("alembic.ini")
    cfg.attributes["sqlalchemy.url"] = settings.test_database_url
    #downgrade untill the orginal databsse
    command.downgrade(cfg, "base")
    #upgrade untill the current
    command.upgrade(cfg, "head")
    yield

#applied after each test
@pytest.fixture(autouse=True)
def clean_tables():
    # Runs after every test: empty all tables, keep the schema.
    yield
    #extract the table names
    tables = ", ".join(f'"{t.name}"' for t in SQLModel.metadata.sorted_tables)
    with Session(engine) as session:
        session.exec(text(f"TRUNCATE {tables} RESTART IDENTITY CASCADE"))
        session.commit()