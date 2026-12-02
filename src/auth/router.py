from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlmodel import select

from . import schemas
from ..database import SessionDep
from .security import create_access_token, get_password_hash, verify_password
from .models import User
router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register",response_model=schemas.UserOutput,
             status_code=status.HTTP_201_CREATED)
def user_register(user:schemas.UserCreate,session:SessionDep):
    # Emails are stored lowercase, so normalize the input once and use it everywhere.
    email = user.email.lower().strip()

    # Is there already a user with this email? (SELECT * FROM users WHERE email = ... LIMIT 1)
    existing_user = session.exec(select(User).where(User.email == email)).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered",
        )

    new_user = User(
        full_name=user.full_name,
        email=email,
        hashed_password=get_password_hash(user.password),
    )
    session.add(new_user)
    session.commit()
    session.refresh(new_user)
    return new_user



@router.post("/login",response_model=schemas.Token)
def user_login(session:SessionDep,
                user_credintials:OAuth2PasswordRequestForm =Depends()):
    user_email=user_credintials.username.lower().strip()
    user=session.query(User).filter(User.email==user_email).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid Credentials",
        )
    if not verify_password(user_credintials.password,user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid Credentials",
        )
    access_token = create_access_token(data={"user_id": user.id})
    return { "access_token": access_token, "token_type": "bearer" }