from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from .auth.router import router as auth_router
from .applications.router import router as applications_router

app = FastAPI()
app.include_router(auth_router)
app.include_router(applications_router)

# Serve the built React app. Mounted last so the API routes above match first.
# The folder only exists in the Docker image (copied from the Node build stage),
# so skip it locally, where Vite's dev server serves the frontend instead.
FRONTEND_DIST = Path("frontend_dist")
if FRONTEND_DIST.is_dir():
    app.mount("/", StaticFiles(directory=FRONTEND_DIST, html=True), name="frontend")
