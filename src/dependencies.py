from typing import Annotated

from fastapi import Depends, HTTPException, status

from .auth import models
from .auth.security import oauth2_scheme, verify_access_token
from .database import SessionDep


def get_current_user(session: SessionDep, token:Annotated[str, Depends(oauth2_scheme)]):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    user_id = verify_access_token(token, credentials_exception)
    
    user = session.query(models.User).filter(models.User.id == user_id).first()

    if user is None:
        raise credentials_exception
    return user

CurrentUserDep=Annotated[models.User, Depends(get_current_user)]
