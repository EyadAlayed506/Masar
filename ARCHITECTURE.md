# Job Tracker --- Architecture

## 1. System Overview

Job Tracker is a backend application that allows users to manage their
job and internship applications. It provides authentication and
application management through a REST API.

### System Architecture

``` text
                 Client
                   |
                   | HTTP Requests / JSON
                   v
       +---------------------------+
       |       Docker Compose      |
       |                           |
       |   +-------------------+   |
       |   |      FastAPI      |   |
       |   | Authentication    |   |
       |   | Applications      |   |
       |   +---------+---------+   |
       |             |             |
       |             | SQL Queries |
       |             v             |
       |   +-------------------+   |
       |   |    PostgreSQL     |   |
       |   | Users             |   |
       |   | Applications      |   |
       |   +-------------------+   |
       +---------------------------+
```

### Component Responsibilities

  -----------------------------------------------------------------------
  Component                           Responsibility
  ----------------------------------- -----------------------------------
  Client                              Sends HTTP requests, receives
                                      responses, and stores the access
                                      token for authenticated requests.

  FastAPI                             Handles HTTP requests, route
                                      matching, dependency resolution,
                                      request validation, and HTTP
                                      responses.

  PostgreSQL                          Stores users and job applications
                                      persistently.

  Docker Compose                      Runs and connects the FastAPI and
                                      PostgreSQL containers.
  -----------------------------------------------------------------------

The client communicates with FastAPI through HTTP, while FastAPI
communicates with PostgreSQL to retrieve and modify application data.

------------------------------------------------------------------------

## 2. Technology Stack

  Layer                     Choice
  ------------------------- ------------------
  Backend Framework         FastAPI
  Database                  PostgreSQL
  ORM                       SQLModel
  Data Validation           Pydantic
  Authentication            JWT
  Password Security         Password hashing
  Database Migrations       Alembic
  Containerization          Docker
  Container Orchestration   Docker Compose
  Testing                   Pytest

For the reasoning behind these technology choices and other
architectural decisions, see [DECISIONS.md](DECISIONS.md).

------------------------------------------------------------------------

## 3. Project Structure

The project follows a feature-based organization. Authentication-related
files are grouped inside `auth/`, while application-related files are
grouped inside `applications/`.

``` text
job_tracker/
├── src/
│   ├── __init__.py
│   ├── auth/
│   │   ├── __init__.py
│   │   ├── router.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   └── security.py
│   ├── applications/
│   │   ├── __init__.py
│   │   ├── router.py
│   │   ├── models.py
│   │   └── schemas.py
│   ├── database.py
│   ├── dependencies.py
│   ├── config.py
│   └── main.py
├── tests/
│   ├── __init__.py
│   ├── conftest.py
│   ├── test_auth.py
│   └── test_applications.py
├── alembic/
│   └── versions/
├── .env
├── .env.example
├── .gitignore
├── alembic.ini
├── Dockerfile
├── compose.yml
├── requirements.txt
├── README.md
├── SCOPE.md
├── DECISIONS.md
└── ARCHITECTURE.md
```

### Folder and File Responsibilities

  -----------------------------------------------------------------------
  File / Folder                       Responsibility
  ----------------------------------- -----------------------------------
  `auth/router.py`                    Defines registration and login
                                      endpoints. Handles HTTP requests
                                      and coordinates authentication
                                      operations.

  `auth/models.py`                    Defines the User database table
                                      using SQLModel.

  `auth/schemas.py`                   Defines authentication request and
                                      response schemas.

  `auth/security.py`                  Contains password hashing, password
                                      verification, JWT creation, and JWT
                                      decoding and verification
                                      functions.

  `applications/router.py`            Defines application CRUD endpoints
                                      and performs application database
                                      operations.

  `applications/models.py`            Defines the Application database
                                      table using SQLModel.

  `applications/schemas.py`           Defines application creation,
                                      update, and response schemas.

  `database.py`                       Creates the database engine and
                                      provides the `get_session`
                                      dependency.

  `dependencies.py`                   Contains reusable FastAPI
                                      dependencies, particularly
                                      `get_current_user`.

  `config.py`                         Loads and manages application
                                      configuration and environment
                                      variables.

  `main.py`                           Creates the FastAPI application and
                                      registers the routers.

  `tests/`                            Contains automated tests for
                                      authentication and application
                                      endpoints.

  `tests/conftest.py`                 Defines shared pytest fixtures.

  `alembic/`                          Contains database migration
                                      scripts.
  -----------------------------------------------------------------------

### Architectural Responsibilities

-   **Routers:** Handle HTTP endpoints and coordinate operations. They
    do not define database tables or security utility functions.
-   **Models:** Define database tables and their relationships.
-   **Schemas:** Define the structure and validation rules for incoming
    and outgoing API data.
-   **Security:** Contains reusable password and JWT functions.
-   **Dependencies:** Contains reusable FastAPI dependencies, including
    authentication.
-   **Database:** Manages the database engine and database sessions.

For V1, database operations are performed directly inside the routers. A
separate service or repository layer is not introduced.

------------------------------------------------------------------------

## 4. Request Flows

This section describes how requests travel through the application, from
the client to the database and back. Two important request flows are
covered: login and updating an application.

### 4.1 Login --- Credentials to Access Token

The login process authenticates the user and generates an access token
that the client can use for subsequent protected requests.

#### Request Flow

``` text
Client
  |
  | POST /auth/login
  | Email + Password (OAuth2 form)
  v
FastAPI
  |
  | Route matching and request handling
  v
auth/router.py
  |
  | Query user by email
  v
PostgreSQL
  |
  | Return user record
  v
auth/router.py
  |
  | Call verify_password()
  | Call create_access_token()
  v
auth/security.py
  |
  | Generate access token
  v
auth/router.py
  |
  | Return access token
  v
FastAPI
  |
  | Serialize response
  v
Client
```

#### Step-by-Step Explanation

1.  The client sends a `POST /auth/login` request containing the email
    and password using OAuth2 form data.
2.  FastAPI routes the request to the login endpoint in
    `auth/router.py`.
3.  The endpoint normalizes the email and queries PostgreSQL to retrieve
    the corresponding user.
4.  If the user exists, the endpoint calls `verify_password()` from
    `auth/security.py` to compare the submitted password with the stored
    password hash.
5.  If the password is valid, the endpoint calls `create_access_token()`
    from `auth/security.py`.
6.  The security function generates a signed JWT containing the user's
    ID (`user_id`) and expiration time (`exp`).
7.  The endpoint returns the access token and token type to FastAPI.
8.  FastAPI serializes the response and sends it to the client.

**Successful response (200 OK):**

``` json
{
    "access_token": "<jwt_token>",
    "token_type": "bearer"
}
```

If the credentials are incorrect, the API returns `401 Unauthorized`.

### 4.2 Update Application --- Token to Response

Updating an application requires authentication and ownership
verification to ensure that users can only modify their own
applications.

#### Request Flow

``` text
Client
  |
  | PATCH /applications/{id}
  | Authorization: Bearer <token>
  | JSON request body
  v
FastAPI
  |
  |----------------------------------|
  |                                  |
  | Resolve dependencies             | Validate request data
  |                                  |
  v                                  v
dependencies.py                 ApplicationUpdate
  |                                  |
  | get_current_user()               | Validate fields and types
  |                                  |
  v                                  |
auth/security.py                    |
  |                                  |
  | verify_access_token()            |
  | 1. Verify signature              |
  | 2. Check expiration              |
  | 3. Decode JWT payload            |
  | 4. Extract user ID (user_id)     |
  |                                  |
  v                                  |
dependencies.py                     |
  |                                  |
  | Retrieve authenticated user     |
  v                                  |
PostgreSQL                          |
  |                                  |
  | Return user                      |
  |                                  |
  |----------------------------------|
                   |
                   | Both must succeed
                   v
          applications/router.py
                   |
                   | Find application using:
                   | application_id AND user_id
                   v
              PostgreSQL
                   |
                   | Return owned application
                   v
          applications/router.py
                   |
                   | Apply requested changes
                   | Update status_updated_at
                   | if status changed
                   | Save changes
                   v
              PostgreSQL
                   |
                   | Return updated application
                   v
                 FastAPI
                   |
                   | Serialize response
                   v
                 Client
```

#### Step-by-Step Explanation

**1. Client sends the request**

The client sends a PATCH request containing the application ID in the
URL, the JWT in the Authorization header, and the fields it wants to
update in the JSON body.

Example:

``` http
PATCH /applications/15
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

``` json
{
    "status": "interview"
}
```

**2. FastAPI resolves dependencies**

FastAPI resolves the `get_current_user()` dependency defined in
`dependencies.py`. The dependency receives the access token extracted
from the Authorization header.

**3. Decode and verify the JWT**

`get_current_user()` calls `verify_access_token()` from
`auth/security.py`. The function verifies the token signature, checks
whether it has expired, decodes the token payload, and returns the user
ID from its `user_id` claim.

If the token is invalid or expired, or has no `user_id` claim,
authentication fails with `401 Unauthorized`.

**4. Retrieve the authenticated user**

After successful token verification, `get_current_user()` uses the
returned user ID to retrieve the corresponding user from
PostgreSQL. If the user does not exist, authentication fails.

**5. Validate the request data**

FastAPI validates the incoming request body against the
`ApplicationUpdate` schema defined in `applications/schemas.py`. Invalid
data results in `422 Unprocessable Entity`.

Dependency resolution and request validation both happen before the
endpoint executes. FastAPI resolves dependencies before validating the endpoint's
request fields; therefore, if the access token is missing or invalid and the
request body is also invalid, authentication fails first and the API returns
`401 Unauthorized`.

**6. Retrieve the application**

Once the dependencies and request validation succeed, the endpoint in
`applications/router.py` executes. It retrieves the application using
both the application ID from the URL and the authenticated user's ID.

This ensures that users can only access and modify their own
applications. If the application does not exist or belongs to another
user, the API returns `404 Not Found`.

**7. Update the application**

The endpoint applies the requested changes. If the application status
actually changes, `status_updated_at` is updated. Otherwise, its
existing value is preserved. The updated application is then saved to
PostgreSQL.

**8. Return the response**

The endpoint returns the updated application. FastAPI serializes the
result using the configured response schema and sends the HTTP response
to the client.

**Successful response: 200 OK**

The response contains the updated application without exposing internal
database or authentication information.

------------------------------------------------------------------------

## 5. Runtime

This section describes how the application runs using Docker Compose and
how the FastAPI container communicates with PostgreSQL.

### 5.1 Docker Compose Services

Docker Compose defines two main services:

  Service      Responsibility
  ------------ -------------------------------
  `api`        Runs the FastAPI application.
  `postgres`   Runs the PostgreSQL database.

Both services run in separate containers and communicate through the
Docker Compose network.

### 5.2 Database Connection

The FastAPI application connects to PostgreSQL using the database
service name as the hostname.

The connection string follows this structure:

``` text
postgresql://<user>:<password>@postgres:5432/<database>
```

The hostname is `postgres` because it matches the PostgreSQL service
name defined in `compose.yml`.

Docker Compose provides internal networking between the services,
allowing the API container to communicate with PostgreSQL using this
service name.

**Important:** Inside the API container, `localhost` refers to the API
container itself, not the PostgreSQL container.

### 5.3 Database Persistence

Docker Compose uses a named volume to persist PostgreSQL data.

The volume is defined in `compose.yml`:

``` yaml
volumes:
  postgres_data:
```

It is mounted to PostgreSQL's data directory:

``` yaml
volumes:
  - postgres_data:/var/lib/postgresql/data
```

This ensures that database records persist even when the PostgreSQL
container is stopped, removed, or recreated. The volume is managed
separately from the container lifecycle.

### 5.4 Database Migrations

Database migrations run automatically when the API container starts. The container startup command first runs `alembic upgrade head` to apply any pending migrations, and then starts the FastAPI application.

If a migration fails, the startup process must stop rather than starting the API against an outdated database schema. This startup behavior is intended for the single API-container V1 deployment.

### 5.5 Environment Variables

The application and database receive their configuration through environment variables.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string used by the application. |
| `POSTGRES_DB` | PostgreSQL database name. |
| `POSTGRES_USER` | PostgreSQL username. |
| `POSTGRES_PASSWORD` | PostgreSQL password. |
| `SECRET_KEY` | Secret used to sign and verify JWTs. |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Defines the access token expiration duration. |
| `TEST_DATABASE_URL` | Connection string for the separate test database used by automated tests. |

Environment variable values are stored in `.env`, which is excluded from
version control through `.gitignore`.

An `.env.example` file documents the required environment variables
without exposing actual credentials or secrets.

------------------------------------------------------------------------

**End of Architecture Document**
