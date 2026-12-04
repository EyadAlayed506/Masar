# Job Tracker

A backend API for tracking job and internship applications: register, log in, and manage your own applications with status filtering and company search.

> Status: in development (V1)

## Documentation

- [SCOPE.md](SCOPE.md): what V1 does and doesn't do
- [ARCHITECTURE.md](ARCHITECTURE.md): how it's built
- [DECISIONS.md](DECISIONS.md): why it's built this way
- [ROADMAP.md](ROADMAP.md): day-by-day plan to finish V1

## Tech stack

FastAPI · PostgreSQL · SQLModel · Alembic · JWT · pytest · Docker Compose

## Running locally

You need [Docker Desktop](https://www.docker.com/products/docker-desktop/).

1. Copy the example settings and fill in real values:
   ```
   cp .env.example .env
   ```
   Set `POSTGRES_PASSWORD` (and use the same password in both database URLs) and a `SECRET_KEY` (for example from `openssl rand -hex 32`).
2. Start the API and the database:
   ```
   docker compose up --build
   ```
   The API container runs `alembic upgrade head` before it starts, so the tables are created automatically.
3. Open the interactive docs at <http://localhost:8000/docs>.

To stop everything: `docker compose down`. Add `-v` to also delete the database data.

## Running tests

Tests run on your machine with [uv](https://docs.astral.sh/uv/) against a separate `job_tracker_test` database inside the Postgres container. They never touch the dev database.

1. Start Postgres: `docker compose up -d`
2. Create the test database (once):
   ```
   docker compose exec postgres createdb -U job_tracker job_tracker_test
   ```
3. Install dependencies and run the tests:
   ```
   uv sync
   uv run pytest -v
   ```

The tests apply the Alembic migrations to the test database at the start of each run and empty the tables after every test.

## API overview

All `/applications` endpoints need a token: log in, then send `Authorization: Bearer <access_token>`. In Swagger, use the **Authorize** button.

| Method | Path | Auth | Success | Notes |
|---|---|---|---|---|
| POST | `/auth/register` | No | `201` user (`id`, `full_name`, `email`, `created_at`) | `409` if the email exists, `422` for invalid input |
| POST | `/auth/login` | No | `200` `{access_token, token_type}` | Form data (`username` = email, `password`). `401` for wrong credentials |
| POST | `/applications/` | Yes | `201` application | `status` defaults to `applied` |
| GET | `/applications/` | Yes | `200` list of applications | Optional `status` (exact) and `company` (partial, case-insensitive) filters. Newest status change first |
| GET | `/applications/{application_id}` | Yes | `200` application | `404` if missing or another user's |
| PATCH | `/applications/{application_id}` | Yes | `200` application | Send only the fields to change. `{}` or `null` for `company_name`, `position` or `status` gives `422` |
| DELETE | `/applications/{application_id}` | Yes | `204` no body | `404` if missing or another user's |

Missing, invalid or expired tokens get `401`. An application looks like this:

```json
{
  "id": 1,
  "company_name": "Acme",
  "position": "Backend Intern",
  "employment_type": "internship",
  "work_mode": "remote",
  "status": "applied",
  "applied_at": null,
  "status_updated_at": "2026-12-04T10:15:30.123456Z"
}
```

Allowed values: `status` is one of `applied`, `assessment`, `interview`, `offer`, `rejected`, `withdrawn`. `employment_type` is `internship`, `full_time`, `part_time` or `coop`. `work_mode` is `on_site`, `remote` or `hybrid`.
