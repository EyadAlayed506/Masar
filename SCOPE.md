# Job Tracker Application — V1 Scope

## 1. Purpose

The Job Tracker helps job seekers manage multiple job and internship applications in one place. It reduces the need to repeatedly check different email inboxes by giving users a central place to record applications and track known status updates.

V1 is complete when users can register, log in, and create, view, update, and delete their own job applications.

## 2. In Scope / Out of Scope

### In scope (V1)

- User registration and login using JWT authentication.
- Add, view, update, and delete job applications.
- Manually create and update an application's status.
- Optionally provide the application's employment type and work mode.
- View and manage only the applications owned by the authenticated user.
- Retrieve applications through one list endpoint with optional filters:
  - Filter by status using an exact match.
  - Search by company name using a case-insensitive partial match.
  - Use either filter independently or combine them.
- Sort the application list by the most recently updated status first.

### Out of scope (later phases)

- Frontend development and UI/UX; the frontend will be added in a later phase.
- Searching applications by position.
- Gmail or other email integration.
- AI-powered email analysis or automatic status updates.
- Tags.
- Application status history.
- Application outcome visualization showing the flow or breakdown of applications that result in offers and rejections.
- Pagination.
- Additional profile information such as major, university, and years of experience.
- Job discovery or applying to jobs directly through the platform.
- Password-change and account-deletion endpoints.

## 3. Application Statuses and Enums

Statuses represent the progress of an application that the user knows about. In V1, users update statuses manually when they receive reliable information from the company. Not receiving a response does not mean the application is under review.

### 3.1 Application status

| Status | Meaning | Terminal? |
|---|---|---|
| `applied` | The user has submitted the application. | No |
| `assessment` | The user has received an assessment or test invitation. | No |
| `interview` | The user has received an interview invitation. | No |
| `offer` | The user has received a job offer. | Yes |
| `rejected` | The user has received a rejection. | Yes |
| `withdrawn` | The user has voluntarily withdrawn the application. | Yes |

The `status` column uses a PostgreSQL ENUM named `applicationstatusenum`. The API accepts only the lowercase values listed above; the database type stores the matching uppercase enum member names (`APPLIED`, `ASSESSMENT`, ...) and rejects anything else.

**Default:** A newly created application has the status `applied` if the user does not provide a status. The user may provide another valid status when creating the application.

**Status transitions:** Any status can be changed to any other status in V1. This allows users to correct mistakes or update an application's status without implementing a complex transition workflow.

### 3.2 Employment type

The `employment_type` column uses a PostgreSQL ENUM named `employmenttypeenum`.

Allowed values: `internship`, `full_time`, `part_time`, `coop`.

The field is optional and nullable because the user may not know or may not want to specify the employment type.

### 3.3 Work mode

The `work_mode` column uses a PostgreSQL ENUM named `workmodeenum`.

Allowed values: `on_site`, `remote`, `hybrid`.

The field is optional and nullable. It reminds the user of the work arrangement of the job they applied for.

## 4. Database Tables

The V1 database has two tables: `users` and `applications`.

### 4.1 `users`

| Column | Type | Nullable? | Default | Why |
|---|---|---|---|---|
| `id` | Integer, primary key | No | Auto-increment | Uniquely identifies each user and is referenced by their applications. |
| `full_name` | String | No | None | Identifies the account owner. |
| `email` | String, unique | No | None | Identifies the user during login. |
| `hashed_password` | String | No | None | Allows the backend to verify login credentials without storing the user's original password. |
| `created_at` | DateTime with time zone | No | Current timestamp (UTC) | Records when the user account was created. |

**Constraints and notes:**

- `id` is the primary key.
- `email` must be unique.
- Validate email input using Pydantic's `EmailStr`, then trim and convert it to lowercase before saving it to the database.
- During login, trim and convert the email received in the OAuth2 `username` field to lowercase before looking it up.
- Validate `full_name` with Pydantic: trim leading and trailing whitespace, then require at least one character. Whitespace-only names are invalid.
- Passwords must contain at least 8 characters; reject shorter passwords with `422 Unprocessable Entity`.
- Store a secure password hash, never the raw password.
- Store timezone-aware timestamps in UTC.

### 4.2 `applications`

| Column | Type | Nullable? | Default | Why |
|---|---|---|---|---|
| `id` | Integer, primary key | No | Auto-increment | Uniquely identifies each application so the user can retrieve, update, or delete one specific application, including when applying to the same company more than once. |
| `company_name` | String | No | None | Identifies the company and supports case-insensitive partial search by company name. |
| `position` | String | No | None | Identifies the role the user applied for. Searching by position is deferred to a later phase. |
| `employment_type` | PostgreSQL ENUM (`employmenttypeenum`) | Yes | None | Records the kind of opportunity the user is tracking. Allowed values are listed in Section 3.2. |
| `work_mode` | PostgreSQL ENUM (`workmodeenum`) | Yes | None | Records whether the job is on-site, remote, or hybrid, helping the user remember the work arrangement. |
| `status` | PostgreSQL ENUM (`applicationstatusenum`) | No | `applied` | Records the application's current known stage. The database restricts this field to the allowed values listed in Section 3.1. |
| `user_id` | Integer, foreign key to `users.id` | No | None | Links each application to its owner so users can retrieve and manage only their own applications. |
| `applied_at` | DateTime with time zone (stored in UTC) | Yes | None; entered by the user | Records when the user actually submitted the job application. The user provides this date; it is not generated automatically by the system. Nullable because the user may not remember when they applied. |
| `status_updated_at` | DateTime with time zone | No | Current timestamp (UTC) | Records when the application's status was last changed. |

**Constraints and notes:**

- `id` is the primary key.
- `user_id` references `users.id`; add an index on `user_id` because application-list queries are performed for a specific user.
- Use `ON DELETE CASCADE`: if a user account is deleted, that user's application records are deleted as well.
- Validate `company_name` and `position` with Pydantic: trim leading and trailing whitespace, then require at least one character. Whitespace-only values are invalid.
- `employment_type`, `work_mode`, and `applied_at` may be omitted or set to `null`.
- `status` defaults to `applied` when it is omitted during creation.
- `status_updated_at` is set when an application is created. On update, it changes only when the new status differs from the current status. Submitting the same status again must not reset the timestamp.
- Store timezone-aware timestamps in UTC.
- No separate `companies` table is needed in V1. The company name is stored directly in each application record.

## 5. API Endpoints

All application endpoints require authentication. Registration and login do not require authentication.

| Method | Path | Auth? | Request body / parameters | Success code | Error codes |
|---|---|---|---|---|---|
| POST | `/auth/register` | No | Required: `full_name`, `email`, `password` (minimum 8 characters) | `201 Created` | `409` (email already registered), `422` (invalid input) |
| POST | `/auth/login` | No | OAuth2 form data: `username` (user's email) and `password` | `200 OK` | `401` (incorrect credentials), `422` (invalid input) |
| POST | `/applications` | Yes | Required: `company_name`, `position`. Optional: `applied_at`, `employment_type`, `work_mode`, `status` (defaults to `applied`) | `201 Created` | `401` (missing or invalid token), `422` (invalid input) |
| GET | `/applications` | Yes | Optional query parameters: `status`, `company` | `200 OK` | `401` (missing or invalid token), `422` (invalid query parameter) |
| GET | `/applications/{application_id}` | Yes | Path parameter: `application_id` | `200 OK` | `401` (missing or invalid token), `404` (application not found or belongs to another user) |
| PATCH | `/applications/{application_id}` | Yes | Optional fields to update: `company_name`, `position`, `employment_type`, `work_mode`, `status`, `applied_at` | `200 OK` | `401` (missing or invalid token), `404` (application not found or belongs to another user), `422` (invalid input) |
| DELETE | `/applications/{application_id}` | Yes | Path parameter: `application_id` | `204 No Content` | `401` (missing or invalid token), `404` (application not found or belongs to another user) |

### Endpoint notes

- `GET /applications` supports the optional `status` and `company` filters described in Section 2.
- `GET /applications` sorts results by `status_updated_at` in descending order, then by `id` in descending order as a tie-breaker.
- This ordering puts applications with the most recently updated status first. The `id` provides a consistent order when two applications have the same `status_updated_at` timestamp.
- Login uses FastAPI's OAuth2 password form. The form field is named `username`, but its value is the user's email address.
- A successful login returns an access token with `access_token` and `token_type` fields.
- For `PATCH /applications/{application_id}`, the API returns `422 Unprocessable Entity` if the body is empty (`{}`) or sets `company_name`, `position`, or `status` to `null`, because there is nothing to update or those fields are non-nullable.
- For `PATCH /applications/{application_id}`, `employment_type`, `work_mode`, and `applied_at` may be set to `null` to clear their values because those fields are nullable.
- `DELETE` returns no response body (`204 No Content`).


## 6. Rules

These rules are mandatory for all V1 endpoints, database operations, and tests.

### 6.1 Security

- All database credentials and security secrets must be stored in environment variables, never hardcoded in source code.
- JWT tokens must have an expiration time configured through an environment variable.
- The `.env` file must be included in `.gitignore`.
- User passwords must be securely hashed before being stored in the database.
- Original passwords must never be stored in the database.
- `hashed_password` must never appear in API responses.

### 6.2 Authentication and ownership

- Registration and login are the only endpoints that do not require authentication.
- All `/applications` endpoints require a valid, unexpired access token.
- Every application query must be restricted to the currently authenticated user's `user_id`.
- The backend must obtain `user_id` from the authenticated user, not from the request body.
- Users can only retrieve, update, and delete their own applications.
- If an application does not exist or belongs to another user, the API must return `404 Not Found` in both cases.
- Requests with missing, invalid, or expired access tokens must return `401 Unauthorized` for protected endpoints.

### 6.3 Data consistency

- Email addresses must be trimmed and converted to lowercase before being stored and before login lookup.
- Required string fields must be trimmed before storage.
- Whitespace-only values are invalid for required string fields.
- All timestamps must be timezone-aware and stored in UTC.
- `status_updated_at` must be updated only when the new status differs from the current status.
- Submitting the same status again must not change `status_updated_at`.
- A new application must default to `applied` when no status is provided.
- Application status, employment type, and work mode must accept only their defined enum values.
- `employment_type`, `work_mode`, and `applied_at` may be `null`.

### 6.4 Testing

- Tests must run against a separate test database, never the development database.
- Every core endpoint must be tested with valid input values and relevant error cases.
- Tests must verify actual response data and values, not only HTTP status codes.
- Registration tests must verify that user information is stored correctly and passwords are hashed.
- Authentication tests must verify successful login and rejection of incorrect credentials.
- Protected endpoint tests must verify that missing or invalid authentication returns `401`.
- Application tests must verify that users can only access and manage their own applications.
- Application-specific tests must verify that nonexistent applications and applications belonging to another user return `404`.
- Tests must cover successful application creation, retrieval, updating, and deletion.
- Tests must verify the default application status.
- Tests must verify that `status_updated_at` changes when the status changes and remains unchanged when the same status is submitted again.

### 6.5 Repository hygiene

- A `.gitignore` file must be created from the beginning to exclude sensitive files and unnecessary generated files.
- An `.env.example` file must document the required environment variables without containing real secrets.
- The `.env` file and other sensitive credentials must never be committed to the repository.
- Important technical and architectural decisions must be documented in `DECISIONS.md`.


### 6.6 Code organization

- V1 uses feature-based folders for authentication and applications.
- Routers perform their feature's database operations directly. V1 does not introduce a separate service or repository layer.
- Shared database-session setup belongs in `database.py`.
- Reusable authentication dependencies, including `get_current_user`, belong in `dependencies.py`.
- Password hashing, password verification, and JWT creation/decoding belong in `auth/security.py`.
- Database table models and API request/response schemas remain separate.


## 7. Open Questions

Only the response body shape for each endpoint remains open.

| Question | What needs to be decided | When to decide |
|---|---|---|
| What should each endpoint return in its success response body? | Define the response fields for registration, application creation, application list, retrieving one application, and updating an application. The login response is already defined in the endpoint notes. DELETE returns no body (`204 No Content`). | Before implementing the response schemas for each endpoint. |

## 8. Final V1 Boundary

V1 focuses on a working backend that supports user authentication and personal job-application management. It deliberately avoids frontend development, email integration, AI automation, pagination, and other features that can be added later.

The implementation should follow the scope and rules in this document. Any new feature should be treated as a later-phase addition unless the V1 scope is explicitly revised.
