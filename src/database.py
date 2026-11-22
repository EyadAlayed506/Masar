from typing import Annotated

from fastapi import Depends
from sqlmodel import Session, SQLModel, create_engine
from .config import settings
SQLALCHEMY_DATABASE_URL =settings.database_url
engine = create_engine(SQLALCHEMY_DATABASE_URL)
    
def create_tables():
    SQLModel.metadata.create_all(engine)


def get_session():
    with Session(engine) as session:
        yield session



SessionDep = Annotated[Session, Depends(get_session)]