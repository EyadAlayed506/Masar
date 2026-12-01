from fastapi import APIRouter, HTTPException, status
from sqlmodel import select
from . import schemas
from ..database import SessionDep
from .security import get_password_hash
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
