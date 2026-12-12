# Job Tracker frontend

React + Vite + TypeScript client for the Job Tracker API (Phase 1: no AI).

## Run it

1. Start the API from the repo root: `docker compose up -d` (serves http://localhost:8000).
2. In this folder:

   ```powershell
   npm install
   npm run dev
   ```

3. Open http://localhost:5173.

The API has no CORS. The Vite dev server proxies `/auth` and `/applications` to `http://localhost:8000` (see `vite.config.ts`), and the frontend only calls relative URLs. The list endpoint is called as `/applications/` with the trailing slash; without it FastAPI answers with a redirect to the API's own origin.

Other scripts: `npm run typecheck`, `npm run build` (output in `dist/`, ignored by git).

## What's here

| Screen | API calls |
|---|---|
| Sign in / Create account | `POST /auth/login` (form fields `username`, `password`), `POST /auth/register` |
| Applications list: newest status change first, search, status counts that act as filters | `GET /applications/` |
| Row details (expand in place), edit, delete with confirmation | `PATCH /applications/{id}` (only changed fields), `DELETE /applications/{id}` |
| New application | `POST /applications/` |

- The JWT is kept in `localStorage`. Any 401 on an authenticated call signs you out and shows "Your session expired".
- Search and the status filter run on the loaded list, so they're instant and the counts always show every status.
- English and Arabic UI (full right-to-left), light and dark themes. Both choices are remembered in this browser.
- Styles use the design tokens from the design workspace (`src/styles/tokens.css`, `base.css`); layout and components are in `src/styles/app.css`.

## Not in Phase 1

The "Needs review" agent proposals and the chat panel from the design need endpoints that don't exist yet. The API also has no "current user" endpoint, so the header doesn't show your name.

## Local test account

`.test-account` (git-ignored) holds a test login created against the local database for manual testing.
