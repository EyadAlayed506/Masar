from typing import Annotated

from pydantic import BaseModel, Field, EmailStr, StringConstraints
from datetime import datetime

class UserCreate(BaseModel):
    # Trim spaces on full_name only, so "   " fails min_length with a 422.
    # Not model-wide like ApplicationCreate: that would also strip the password,
    # and login (which doesn't strip) would then fail for passwords with edge spaces.
    full_name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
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
