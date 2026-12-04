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

# function scope: a new client per test, so headers don't leak to other tests
# autouse=False: only runs for tests that ask for "client", since they need its value
@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c  # yield (not return) keeps the client open until the test ends

# Runs once before all tests: rebuild the test DB schema from the migrations
@pytest.fixture(scope="session", autouse=True)
def migrate_test_db():
    # Runs once per test run: rebuild the test DB from the Alembic migrations.
    cfg = Config("alembic.ini")
    cfg.attributes["sqlalchemy.url"] = settings.test_database_url
    # downgrade to base: drop all tables (undo every migration)
    command.downgrade(cfg, "base")
    # upgrade to head: apply every migration up to the latest one
    command.upgrade(cfg, "head")
    yield

# Applied after each test to remove the data
@pytest.fixture(autouse=True)
def clean_tables():
    # Runs after every test: empty all tables, keep the schema.
    yield
    # extract the table names
    tables = ", ".join(f'"{t.name}"' for t in SQLModel.metadata.sorted_tables)
    with Session(engine) as session:
        session.exec(text(f"TRUNCATE {tables} RESTART IDENTITY CASCADE"))
        session.commit()