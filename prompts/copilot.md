# Copilot Assessment Conversation

## User prompt

TDD Kata: Event Ticket Booking System

Objective
The goal of this kata is to design, build, and test a full-stack Event Ticket Booking System. This project will test your skills in API development, database management, frontend implementation, testing, and modern development workflows, including the use of AI tools.

Core Requirements
1. Backend API (RESTful)
You are to build a robust backend API that will serve as the brain of the application.

- Technology: Choose one of the following: Node.js/TypeScript (with Express/NestJS), Python (with Django/FastAPI), or Ruby (with Rails).
- Database: The application must connect to a database (e.g., PostgreSQL, MongoDB, SQLite). An in-memory database is not sufficient.
- User Authentication:
  - Users must be able to register and log in.
  - Implement token-based authentication (e.g., JWT) to secure certain API endpoints.
- API Endpoints:
  - Auth: POST /api/auth/register, POST /api/auth/login
  - Events (Protected):
    - POST /api/events: Add a new event (Admin only).
    - GET /api/events: View a list of all upcoming events.
    - GET /api/events/search: Search for events by name, venue, category, date range, or price range.
    - PUT /api/events/:id: Update an event's details (Admin only).
    - DELETE /api/events/:id: Delete an event (Admin only).
  - Bookings (Protected):
    - POST /api/events/:id/book: Book tickets. Request body: `{ "tickets": 2 }`.
    - POST /api/events/:id/add-seats: Add seats (Admin only).
    - GET /api/bookings/me: View the logged-in user's bookings.
    - POST /api/bookings/:id/cancel: Cancel a booking (only the user who made it).

Each event must have a unique ID, event code, name, venue, category, date and time, ticket price, and number of seats available.

Business rules:

- Unique event code.
- Ticket count must be a whole number of at least 1 and cannot exceed available seats.
- No past events can be booked.
- Every successful booking is stored with user, event, ticket count, total price at booking, booking date/time, and status.
- Only the booking owner can cancel before the event starts.
- Cancellation marks the booking cancelled and restores seats.
- A booking cannot be cancelled twice.

2. Frontend Application

- Use HTML5, CSS3, Tailwind, and React.
- User registration and login forms.
- Dashboard/homepage showing upcoming events.
- Search and filter events.
- Book button with ticket count; disabled for sold-out or started events.
- My Bookings page with cancel button for cancellable bookings.
- Admin UI to add, update, delete, and add seats.
- Responsive, visually appealing UX.

Process and Technical Guidelines:

- Test-driven development with red-green-refactor evidence.
- Clean, readable, maintainable code and SOLID practices.
- Frequent Git commits with clear messages.
- AI co-authorship trailers for commits where AI was used.
- README with a detailed "My AI Usage" section.
- Interview discussion about AI usage.
- Public Git repository or Git bundle.
- Comprehensive README, setup instructions, screenshots, test report, and complete AI chat history.
- Fresh repository; first commit after assessment receipt.
- No plagiarism.

## Assistant response

The assistant selected Node.js/TypeScript, Express, SQLite, React, Vite, and Tailwind. It created a fresh monorepo with persistent SQLite storage, JWT authentication, role-based authorization, transactional event and booking services, REST routes, a responsive SPA, backend API tests, frontend component tests, setup documentation, test reporting, and an AI usage section. It also ran tests and builds, diagnosed failures, and corrected the implementation.
