from fastapi import FastAPI
from fastapi import APIRouter
router = APIRouter()

@router.post("/auth/register")
def user_register()