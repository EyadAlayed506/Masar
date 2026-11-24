FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
#copy all the migration files
COPY alembic.ini .
COPY ./migrations ./migrations
#copy all the src folder into /app inside the continer
COPY ./src ./src

EXPOSE 8000
CMD ["sh", "-c", "alembic upgrade head && uvicorn src.main:app --host 0.0.0.0 --port 8000 --reload"]
