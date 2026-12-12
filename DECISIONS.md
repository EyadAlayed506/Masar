# Job Tracker — Technical Decisions (V1)

This document records the important technical and product decisions made while defining V1 of the Job Tracker. Each decision includes the reason behind it so the implementation can follow the same direction consistently.

## 1. V1 Scope and Simplicity

### 1.1 Keep V1 focused on manual job-application tracking

**Decision:** V1 supports registration, login, and manual creation, retrieval, updating, and deletion of a user's job applications.

**Reason:** The first version should be a complete backend that is small enough to build, test, and understand end to end. Features such as Gmail integration, AI-powered email analysis, automatic status updates, frontend development, tags, pagination, and application history can be considered in later phases.

### 1.2 Exclude password change and account deletion

**Decision:** Password-change and account-deletion endpoints are not part of V1.

**Reason:** They are not required for the V1 core workflow and introduce additional behavior and security questions. They can be added in a later phase if needed.

## 2. Authentication and Security

### 2.1 Use JWT access tokens

**Decision:** Use JWT access tokens to authenticate users on protected application endpoints.

**Reason:** JWT provides a straightforward way to identify the authenticated user when accessing protected routes.

### 2.2 Use OAuth2 password form for login

**Decision:** Use FastAPI's OAuth2 password form for `POST /auth/login`. The form field named `username` contains the user's email address, along with the `password` field.

**Reason:** This works with FastAPI's OAuth2 authentication flow and the Swagger UI Authorize button, which expects form data with a `username` field. The application still identifies users by email.

**Implementation note:** Trim and lowercase the email received in the `username` field before looking it up in the database.

### 2.3 JWT tokens must expire

**Decision:** JWT access tokens must have an expiration time. The expiration duration is configured through an environment variable.

**Reason:** If a token is leaked, an expiration time limits how long it can be used.

### 2.4 Store password hashes, not passwords

**Decision:** Store only a secure password hash in the database. Never store or return the original password or `hashed_password`.

**Reason:** A database leak should not directly expose users' original passwords, and password hashes are internal security data that must not be exposed through API responses.

### 2.5 Minimum password length

**Decision:** A password must contain at least 8 characters. Shorter passwords are rejected with `422 Unprocessable Entity`.

**Reason:** A minimum length provides a basic input requirement for account passwords in V1.

### 2.6 Keep secrets in environment variables

**Decision:** Database credentials, JWT secrets, and other sensitive configuration must be supplied through environment variables and must never be hardcoded or committed to Git.

**Reason:** This keeps secrets out of source control and allows configuration to differ between development, testing, and deployment environments.

## 3. Database and Data Modeling

### 3.1 Use PostgreSQL ENUMs for fixed-choice fields

**Decision:** Store application `status`, `employment_type`, and `work_mode` using PostgreSQL ENUM types.

- `applicationstatusenum`: `applied`, `assessment`, `interview`, `offer`, `rejected`, `withdrawn`
- `employmenttypeenum`: `internship`, `full_time`, `part_time`, `coop`
- `workmodeenum`: `on_site`, `remote`, `hybrid`

The API accepts and returns the lowercase values above. The PostgreSQL types store the Python enum member names (`APPLIED`, `FULL_TIME`, `ON_SITE`, ...), because SQLAlchemy maps a Python `Enum` by member name. The type names are the ones SQLAlchemy derives from the enum classes in `src/applications/enums.py`.

**Reason:** These fields have a defined set of allowed values. ENUM types help prevent unsupported values from being stored in the database.

### 3.2 Default application status is `applied`, but allow another status on creation

**Decision:** If the user omits `status` when creating an application, it defaults to `applied`. The user may also provide another valid status in the creation request.

**Reason:** Most applications begin at `applied`, but users may add an application after it has already progressed to an assessment, interview, offer, or another known status. Allowing the status in the creation request avoids requiring a second PATCH request.

### 3.3 Allow any status to transition to any other status

**Decision:** V1 does not enforce a fixed status progression. Any valid status can be changed to any other valid status.

**Reason:** Users may need to correct an earlier entry or record the current known status without being blocked by a workflow. This avoids unnecessary transition logic in V1.

### 3.4 Keep `employment_type` nullable

**Decision:** `employment_type` is optional and nullable. It may be omitted during creation or set to `null` during an update.

**Reason:** The user may not know the employment type or may not consider it relevant when recording an application. The field should not prevent the user from adding or maintaining an application.

### 3.5 Add `work_mode` as an optional, nullable field

**Decision:** Add `work_mode` with the enum values `on_site`, `remote`, and `hybrid`. It is optional and nullable.

**Reason:** It reminds the user whether the job they applied for was onsite, remote, or hybrid. The user may not always know the work arrangement, so it should not be required.

### 3.6 Store the actual application submission date in `applied_at`

**Decision:** `applied_at` is an optional, nullable, timezone-aware timestamp stored in UTC, supplied by the user. It records when the user actually submitted the job application, rather than when the record was created in the tracker. The system never fills it in automatically.

**Reason:** The user may enter an application into the tracker after applying. The date should represent the actual application date, not the date the tracker record was created. It is nullable because the user may not remember when they applied, and a missing date should not prevent them from tracking the application. Defaulting to the current date was rejected because it would silently store an incorrect date that cannot be distinguished from a real one.

### 3.7 Track the last status change with `status_updated_at`

**Decision:** `status_updated_at` is a timezone-aware timestamp stored in UTC. It is initialized when the application is created and updated only when the new status differs from the current status.

**Reason:** The timestamp should represent an actual status change. Submitting the same status again should not make the application appear more recently updated.

### 3.8 Keep the database model to two tables

**Decision:** V1 uses `users` and `applications` tables. Company names are stored directly in the `applications` table; there is no separate `companies` table.

**Reason:** A separate companies table is unnecessary for the current features and would add relationships and complexity without a V1 requirement.

### 3.9 Delete a user's applications with the user record

**Decision:** The `applications.user_id` foreign key uses `ON DELETE CASCADE`.

**Reason:** If a user account is deleted in a later phase or manually removed, their associated application records should not be left orphaned.


### 3.10 Use SQLModel as the ORM

**Decision:** Use SQLModel rather than plain SQLAlchemy for the database models and database operations.

**Reason:** SQLModel combines SQLAlchemy's ORM capabilities with Pydantic-style type annotations and validation. This provides a convenient, type-oriented way to define database tables and work with PostgreSQL in a FastAPI application.

**Implementation note:** Although SQLModel allows a model to be used as both a database table and an API schema, V1 keeps `models.py` and `schemas.py` separate. Database models represent persisted data and database constraints; API schemas define what clients may submit and receive. This separation makes request/response contracts explicit and prevents internal fields such as `hashed_password` from being exposed accidentally.

## 4. API Behavior

### 4.1 Use 404 for another user's application

**Decision:** If an application does not exist or belongs to another user, return `404 Not Found` in both cases.

**Reason:** Returning `403 Forbidden` would reveal that an application exists but belongs to someone else. Returning the same `404` response in both cases avoids disclosing that information.

### 4.2 Scope every application query to the authenticated user

**Decision:** Every application retrieval, update, and deletion query must use both the application identifier and the authenticated user's ID. The backend obtains the user ID from the authenticated user, not from the request body.

**Reason:** This enforces ownership and prevents users from accessing or modifying other users' applications.

### 4.3 PATCH supports partial updates

**Decision:** PATCH updates only the fields included in the request. Fields not included remain unchanged.

**Reason:** A client should be able to update one application field, such as `status`, without resending every other field.

### 4.4 PATCH empty body is invalid

**Decision:** An empty PATCH request body (`{}`) returns `422 Unprocessable Entity`.

**Reason:** An empty update contains no fields to change, so it is not a meaningful update request.

### 4.5 PATCH null behavior follows column nullability

**Decision:** Sending `null` for `company_name`, `position`, or `status` returns `422 Unprocessable Entity`. Sending `null` for `employment_type`, `work_mode`, or `applied_at` is allowed and clears that optional value.

**Reason:** Required, non-nullable fields must retain valid values. Nullable fields can be cleared intentionally.

### 4.6 Sort application lists by most recently updated status

**Decision:** `GET /applications` sorts by `status_updated_at` descending, then by `id` descending:

```sql
ORDER BY status_updated_at DESC, id DESC
```

**Reason:** The user is more interested in applications whose statuses were updated most recently than in the order in which they originally applied. The `id` is a tie-breaker that gives a deterministic order when timestamps are equal, helping keep results stable and tests reliable.

### 4.7 Filter applications by status and company

**Decision:** `GET /applications` supports an optional exact-match `status` filter and an optional case-insensitive partial-match `company` filter. Either filter can be used alone or both can be combined.

**Reason:** These are the two list filters selected for V1. Searching by position and adding more advanced search features are deferred.

### 4.8 Return 204 after successful deletion

**Decision:** `DELETE /applications/{application_id}` returns `204 No Content` with no response body.

**Reason:** The deletion succeeded, and the client does not need the deleted resource returned.

## 5. Code Organization

### 5.1 Routers access the database directly in V1

**Decision:** V1 routers will perform database operations directly, including the relevant database queries and writes. A separate service or repository layer will not be introduced.

**Reason:** Direct database access keeps the first version smaller, with fewer files and abstractions to learn. A service layer can be introduced later if the application's business logic becomes more complex.


### 5.2 Keep security helpers separate from routers

**Decision:** Place password hashing, password verification, JWT creation, and JWT decoding in `src/auth/security.py`. Keep `get_current_user` in `src/dependencies.py`, and keep database-session creation in `src/database.py`.

**Reason:** Security operations are reusable functions and should not be mixed into HTTP endpoint definitions. The authentication router uses password hashing/verification and token creation during registration and login. The current-user dependency uses token decoding/verification on protected requests. Keeping these responsibilities in separate modules avoids unnecessary imports between routers and dependencies and helps prevent circular imports.

## 6. Testing and Repository Practices

### 6.1 Use a separate test database

**Decision:** Automated tests must use a dedicated test database, never the development database.

**Reason:** Tests may create, modify, or delete records. Separating the test database prevents test setup or cleanup from damaging development data.

### 6.2 Keep `.env` out of Git and provide `.env.example`

**Decision:** Create `.gitignore` from the beginning and exclude `.env` and other sensitive or generated files. Provide `.env.example` with the required variable names but no real secrets.

**Reason:** `.gitignore` helps prevent accidental commits of secrets and unnecessary files. `.env.example` tells another developer which environment variables must be configured without exposing credentials.

### 6.3 Record technical decisions

**Decision:** Keep important technical and architectural choices documented in this `DECISIONS.md` file.

**Reason:** The record explains why choices were made, reduces repeated reconsideration, and helps keep future implementation changes consistent.

## 7. Response body schemas (resolved)

**Decision:** Success responses use dedicated response schemas, separate from the table models:

| Endpoint | Response body |
|---|---|
| `POST /auth/register` | `UserOutput`: `id`, `full_name`, `email`, `created_at` |
| `POST /auth/login` | `Token`: `access_token`, `token_type` |
| `POST /applications`, `GET /applications/{id}`, `PATCH /applications/{id}` | `ApplicationRead`: `id`, `company_name`, `position`, `employment_type`, `work_mode`, `status`, `applied_at`, `status_updated_at` |
| `GET /applications` | a list of `ApplicationRead` |
| `DELETE /applications/{id}` | no body (`204 No Content`) |

**Why:** Response schemas control exactly what leaves the API. `hashed_password` can never appear in a response, and `user_id` is left out of `ApplicationRead` because the owner is always the current user. Update and create return the same `ApplicationRead` shape so a client handles one application format everywhere.
