from fastapi import FastAPI

from .auth.router import router as auth_router
from .applications.router import router as applications_router

app = FastAPI()
app.include_router(auth_router)
app.include_router(applications_router)

@app.get("/")
def root():
    return {"message": "Job Tracker API. See /docs"}
