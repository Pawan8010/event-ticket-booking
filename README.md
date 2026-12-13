# Seatly — Event Ticket Booking System

A full-stack, test-driven event ticket booking application built for the Incubyte TDD Kata.

## Project overview

Seatly provides a secure REST API and a responsive React SPA for discovering and booking events.

- Node.js, Express, and TypeScript backend
- SQLite database with persistent tables
- JWT authentication and role-based admin authorization
- React 19, TypeScript, Vite, and Tailwind CSS frontend
- Vitest and Supertest backend tests
- React Testing Library frontend test
- Transactional seat updates and booking cancellation

## Core API

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Register a user |
| POST | `/api/auth/login` | Public | Log in |
| GET | `/api/events` | Authenticated | List upcoming events |
| GET | `/api/events/search` | Authenticated | Search by name, venue, category, date, or price |
| POST | `/api/events` | Admin | Create event |
| PUT | `/api/events/:id` | Admin | Update event |
| DELETE | `/api/events/:id` | Admin | Delete event |
| POST | `/api/events/:id/add-seats` | Admin | Add seats |
| POST | `/api/events/:id/book` | Authenticated | Book tickets |
| GET | `/api/bookings/me` | Authenticated | List user bookings |
| POST | `/api/bookings/:id/cancel` | Authenticated | Cancel owned booking |

## Local setup

Prerequisites:

- Node.js 22.18 or newer
- npm 10 or newer

From the repository root:

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

The frontend runs at `http://localhost:5173` and proxies API requests to `http://localhost:4000`.

To run the backend separately:

```powershell
npm run dev --workspace backend
```

To run the frontend separately:

```powershell
npm run dev --workspace frontend
```

The backend reads `DATABASE_PATH`, `JWT_SECRET`, and `ADMIN_EMAIL` from environment variables. The default database is `data/event-booking.db`.

## Admin setup

Set `ADMIN_EMAIL` to the email address that should receive the admin role. Register that email with `"role": "admin"` in the registration request. The server only grants admin access when the email matches `ADMIN_EMAIL`.

Example:

```json
{
  "name": "Admin",
  "email": "admin@example.com",
  "password": "password123",
  "role": "admin"
}
```

## Test and build

```powershell
npm test
npm run build
```

Coverage report:

```powershell
npm run test:coverage --workspace backend
```

## Business rules

- Event codes must be unique.
- Ticket counts must be positive whole numbers.
- A booking cannot exceed available seats.
- Past events cannot be booked.
- Each booking stores its user, event, ticket count, price-at-booking, booking time, and status.
- Only the booking owner can cancel.
- Cancellation is allowed only before the event starts.
- A cancelled booking cannot be cancelled twice.
- Seat updates are transactional to prevent inconsistent totals.

## Architecture

- `backend/src/db.ts` owns schema creation and SQLite configuration.
- `backend/src/services` contains auth, event, and booking domain logic.
- `backend/src/routes` validates HTTP input and maps domain errors to API responses.
- `backend/src/middleware/auth.ts` verifies JWTs and enforces admin authorization.
- `frontend/src/api.ts` centralizes API calls.
- `frontend/src/App.tsx` implements events, search, auth, bookings, and admin controls.

## Screenshots

The final application can be captured from `http://localhost:5173` after running `npm run dev`.

Suggested screenshots:

1. Event discovery and search dashboard
2. Registration/login dialog
3. My bookings page
4. Admin event management

Place captured images in `docs/screenshots/`.

## Test report

See [TEST_REPORT.md](TEST_REPORT.md).

## My AI Usage

### Tools used

- GitHub Copilot / Copilot SDK in VS Code

### How it was used

- I used Copilot to plan the monorepo structure and API boundaries.
- I used Copilot to draft the initial TypeScript schemas, Express routes, SQLite services, and React UI.
- I used Copilot to generate the API test cases and component test.
- I used Copilot to diagnose TypeScript, SQLite, and test-runner failures, then reviewed and corrected the changes.

### Reflection

AI accelerated boilerplate and test drafting, but I retained responsibility for architecture, security decisions, business-rule validation, and final verification. I reviewed generated code, ran the tests and builds, and corrected errors rather than accepting generated output blindly.

## AI chat history

The complete conversation supplied for this assessment is preserved in [prompts/copilot.md](prompts/copilot.md).
