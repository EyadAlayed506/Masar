from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Query
from sqlmodel import Field, Session, SQLModel, create_engine, select
from pydantic import EmailStr
from datetime import datetime,timezone
#we use index paramter for columns that we frequently ssearch,filter
class User(SQLModel,table=True):
    __tablename__="users"
    #default can be None (because we do not want to insialize id in python)
    #primary key constrains handled by sql
    id:Annotated[int | None,Field(default=None,primary_key=True)]
    full_name:Annotated[str,Field(nullable=False)]
    #index created seperated data structure has the values of email+row_number
    email:Annotated[EmailStr,Field(index=True,unique=True,nullable=False)] 
    hashed_password:Annotated[str,Field(nullable=False)] 
    created_at: Annotated[
    datetime,
    Field(
        default_factory=lambda: datetime.now(timezone.utc),
        nullable=False
    )
]