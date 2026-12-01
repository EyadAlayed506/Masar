from typing import Annotated

from fastapi import Depends
from sqlmodel import Session, create_engine
from src.config import settings
from src.database import get_session
from src.main import app
SQLALCHEMY_DATABASE_URL =settings.test_database_url
engine = create_engine(SQLALCHEMY_DATABASE_URL)

# Tables are created and changed by Alembic migrations (see migrations/),
# not by SQLModel.metadata.create_all().

def get_session_test():
    with Session(engine) as session:
        yield session


app.dependency_overrides[get_session] = get_session_test



