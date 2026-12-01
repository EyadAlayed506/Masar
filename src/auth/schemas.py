from pydantic import BaseModel, Field,EmailStr
from typing import Annotated
from datetime import datetime

class UserCreate(BaseModel):
    full_name:str=Field(min_length=1, max_length=100)
    email:EmailStr
    password:str = Field(..., min_length=8,max_length=128, description="User's password")

class Token(BaseModel):
    access_token: str
    token_type: str="bearer"


class UserOutput(BaseModel):
    id:int
    full_name:str
    email: EmailStr
    created_at:datetime

