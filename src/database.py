from typing import Annotated

from fastapi import Depends
from sqlmodel import Session, create_engine
from .config import settings
SQLALCHEMY_DATABASE_URL =settings.database_url
engine = create_engine(SQLALCHEMY_DATABASE_URL)

# Tables are created and changed by Alembic migrations (see migrations/),
# not by SQLModel.metadata.create_all().

def get_session():
    with Session(engine) as session:
        yield session



SessionDep = Annotated[Session, Depends(get_session)]