# Job Tracker: Day-by-Day Roadmap

A daily plan to finish V1 as defined in [SCOPE.md](SCOPE.md). Tick each box when it's done. If a day runs over, carry the leftover tasks into the next day and keep going.

| Day | Focus | Status |
|---|---|---|
| 1 | Models and enums | ✅ Done |
| 2 | Docker and database connection | ✅ Done |
| 3 | Alembic migrations and cleanup | ✅ Done |
| 4 | Auth schemas and security helpers | ✅ Done |
| 5 | Register and login endpoints | ✅ Done |
| 6 | Current-user dependency and test setup | ✅ Done |
| 7 | Create and list applications | ✅ Done |
| 8 | Get, update and delete applications | ✅ Done |
| 9 | Application tests | ✅ Done |
| 10 | Docs, cleanup and final check | 🟡 Merge the PR into `main` |

---

## Day 1: Models and enums ✅

- [x] `User` model in `src/auth/models.py`
- [x] `Application` model in `src/applications/models.py`
- [x] Enums for `status`, `employment_type` and `work_mode` in `src/applications/enums.py`

## Day 2: Docker and database connection ✅

- [x] `Dockerfile` for the API
- [x] `compose.yml` with the `api` and `postgres` services and a data volume
- [x] Settings loaded from `.env` (`src/config.py`)
- [x] Engine and session dependency (`src/database.py`)
- [x] `/health` endpoint responds

## Day 3: Alembic migrations and cleanup ✅

**Goal:** the tables are created by migrations when the container starts.

- [x] Fix the unfinished `def user_register()` in `src/auth/router.py`. Right now it's a syntax error.
- [x] Remove unused imports from `src/auth/models.py`.
- [x] Make timestamps timezone-aware with `sa_type=DateTime(timezone=True)`.
- [x] Add `alembic` to `requirements.txt` and run `alembic init alembic`.
- [x] In `alembic/env.py`: read the URL from `settings`, import both models, and set `target_metadata = SQLModel.metadata`.
- [x] Run `alembic revision --autogenerate -m "create users and applications"`. Check the generated file for the enum types and `ON DELETE CASCADE`.
- [x] Change the Dockerfile `CMD` to run `alembic upgrade head` first and then start uvicorn (ARCHITECTURE.md §5.4).
- [x] Remove `create_tables()` from `src/database.py`.
- [x] Restore `.env.example` with placeholder values (DECISIONS.md §6.2).

**Done when:** `docker compose up --build` starts cleanly and both tables appear in Postgres.

## Day 4: Auth schemas and security helpers ✅

**Goal:** all the building blocks for auth, with no endpoints yet.

- [x] `src/auth/schemas.py`:
  - `UserCreate`: `full_name`, `email`, `password` (at least 8 characters)
  - `UserRead`: `id`, `full_name`, `email`, `created_at` (never the password)
  - `Token`: `access_token`, `token_type`
- [x] `src/auth/security.py`:
  - `hash_password()` and `verify_password()`
  - `create_access_token()` with an expiry from `ACCESS_TOKEN_EXPIRE_MINUTES`
  - `decode_access_token()`

**Done when:** you can hash and verify a password and create and decode a token in a Python shell.

## Day 5: Register and login endpoints ✅

**Goal:** a user can sign up and get a token.

- [x] `POST /auth/register` returns `201` with `UserRead`, or `409` if the email already exists.
- [x] `POST /auth/login` uses `OAuth2PasswordRequestForm` and returns `200` with `Token`, or `401` for wrong credentials.
- [x] Add the auth router in `src/main.py` with `include_router`.

**Done when:** you can register and log in from the Swagger UI at `http://localhost:8000/docs`.

## Day 6: Current-user dependency and test setup ✅

**Goal:** protected routes work, and tests run against a separate database.

- [x] `get_current_user` in `src/dependencies.py` returns `401` for a missing, invalid or expired token.
- [x] Add a `CurrentUserDep` type alias.
- [x] `tests/conftest.py`: a test database (`TEST_DATABASE_URL`), a session override and a `TestClient` fixture.
- [x] `tests/test_auth.py`: register success, duplicate email (`409`), short password (`422`), login success, wrong password (`401`).

**Done when:** `pytest` passes for every auth test.

## Day 7: Create and list applications ✅

**Goal:** the first two application endpoints.

- [x] `src/applications/schemas.py`: `ApplicationCreate`, `ApplicationRead`.
- [x] `POST /applications` returns `201`. It links the application to the current user, defaults `status` to `applied`, and sets `status_updated_at`.
- [x] `GET /applications`:
  - only returns the current user's applications
  - takes optional `status` and `company` filters
  - sorts by `status_updated_at` descending, then by `id` descending
- [x] Add the applications router in `src/main.py`.

**Done when:** you can create applications in Swagger and list them with the filters.

## Day 8: Get, update and delete applications ✅

  **Goal:** finish the CRUD endpoints.

  - [x] `GET /applications/{id}` returns `404` if the application is missing or belongs to another user.
  - [x] `ApplicationUpdate` schema for `PATCH`:
    - an empty body `{}` returns `422`
    - `company_name`, `position` or `status` set to `null` returns `422`
    - `employment_type`, `work_mode` and `applied_at` can be set to `null`
  - [x] `PATCH /applications/{id}` only changes the fields that were sent, and updates `status_updated_at` when `status` changes.
  - [x] `DELETE /applications/{id}` returns `204` with no body.

  **Done when:** every endpoint in SCOPE.md §5 works in Swagger.

  ## Day 9: Application tests ✅

  **Goal:** prove the rules in SCOPE.md §6.

  - [x] `tests/test_applications.py`:
    - create (`201`) and the default status
    - requests without a token get `401`
    - list filters and sort order
    - another user's application returns `404` (for get, patch and delete)
    - the PATCH empty-body and `null` rules
    - delete returns `204`, then the application is gone
    - deleting a user also deletes their applications

  **Done when:** all tests pass with `pytest`.

  ## Day 10: Docs, cleanup and final check

  **Goal:** the project is ready to show.

  - [x] Fill in the `_TODO_` sections of `README.md`: running locally, running tests, API overview.
  - [x] Check that `.env` is not in Git and `.env.example` is.
  - [x] Remove unused imports and dead code.
  - [x] Settle the open question in DECISIONS.md §7 (response body schemas).
  - [x] Final run: `docker compose down -v`, then `docker compose up --build`, register, log in, use every endpoint, and run `pytest`.
  - [ ] Merge your branch into `main`.

**Done when:** a fresh clone runs with only `.env.example` copied to `.env` and `docker compose up --build`.
