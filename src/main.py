from fastapi import FastAPI,Depends

from .auth.security import oauth2_scheme
from .auth.router import router as auth_router
from .applications.router import router as applications_router
from typing import Annotated
app = FastAPI()
app.include_router(auth_router)
app.include_router(applications_router)
@app.get("/items/")
async def read_items(token: Annotated[str, Depends(oauth2_scheme)]):
    return {"token": token}

@app.get("/")
def root():
    return {"message": "Job Tracker API. See /docs"}
