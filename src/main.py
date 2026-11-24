from fastapi import FastAPI,Depends

from .auth.security import oauth2_scheme
from typing import Annotated
app = FastAPI()
@app.get("/items/")
async def read_items(token: Annotated[str, Depends(oauth2_scheme)]):
    return {"token": token}

@app.get("/")
def root():
    return {"message": "Job Tracker API. See /docs"}
