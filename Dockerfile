# Stage 1: build the React frontend into static files.
FROM node:22-slim AS frontend

WORKDIR /frontend

# Install dependencies first so this layer is cached until the lockfile changes.
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build

# Stage 2: the Python API image.
FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
#copy all the migration files
COPY alembic.ini .
COPY ./migrations ./migrations
#copy all the src folder into /app inside the continer
COPY ./src ./src
# Only the built files from stage 1; Node and node_modules stay behind.
COPY --from=frontend /frontend/dist ./frontend_dist

EXPOSE 8000
# Render sets PORT; fall back to 8000 locally.
CMD ["sh", "-c", "alembic upgrade head && uvicorn src.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
