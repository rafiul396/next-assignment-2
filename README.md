# EventHive – Event & Ticket Booking Platform (Backend)

A scalable, modular REST API for managing community events, ticket reservations with seat-count inventory, and role-based event organization.

- ✅ **Live Deployment:** https://assignment-2-red-one.vercel.app/
- ✅ **Interview Video:** https://drive.google.com/file/d/1m-GIQJLMRzeCNFffPHWAzb6fdK-o2cXO/view?usp=drive_link

---

## Table of Contents

1. [Overview](#overview)
2. [Tech Stack](#tech-stack)
3. [Architecture](#architecture)
4. [User Roles & Permissions](#user-roles--permissions)
5. [Database Schema](#database-schema)
6. [Setup Instructions](#setup-instructions)
7. [Environment Variables](#environment-variables)
8. [Authentication](#authentication)
9. [Response Format](#response-format)
10. [API Documentation](#api-documentation)
11. [Business Rules Summary](#business-rules-summary)
12. [Known Limitations](#known-limitations)

---

## Overview

EventHive lets organizers publish events and lets attendees browse and book tickets. Seat inventory is tracked per event: booking decrements `available_seats`, cancelling restores them, and updating `total_seats` recalculates availability based on tickets already sold.

**Key features**

- JWT authentication with two roles: `attendee` and `organizer`
- Organizers can create, update and delete their own events
- Public event listing and single-event view (with organizer details)
- Ticket booking with automatic seat validation and price calculation
- Booking history and booking cancellation
- Centralized error handling with a custom `AppError` class
- Database-level integrity (CHECK, UNIQUE, NOT NULL, foreign keys)

---

## Tech Stack

| Technology | Usage |
| --- | --- |
| Node.js (LTS 22.x / 24.x) | Runtime |
| TypeScript (strict mode) | Language |
| Express.js 5.x | Web framework |
| PostgreSQL + `pg` (Pool) | Database (no ORM), parameterized raw SQL |
| bcrypt | Password hashing (salt rounds 8–12) |
| jsonwebtoken | JWT generation & verification |
| Zod | Request body / query / path validation |

---

## Architecture

Feature-based (modular) and layered: **route → controller → service → repository**.

```
src/
├── config/            # env, database pool
├── middlewares/       # auth, validation, error handler
├── modules/
│   ├── auth/          # routes, controller, service, repository, schema
│   ├── events/
│   └── bookings/
├── types/             # Express Request type extension (req.user)
├── utils/             # AppError, helpers
├── app.ts
└── server.ts
```

> Adjust the folder tree above if your actual structure differs slightly.

---

## User Roles & Permissions

| Role | Allowed Actions |
| --- | --- |
| `attendee` | Register / log in, browse events, book tickets, view own bookings, cancel own bookings |
| `organizer` | Everything an attendee can do **except** booking tickets for their own events (403), plus create / update / delete their own events |

---

## Database Schema

### `users`

| Field | Constraints |
| --- | --- |
| id | Primary key |
| name | Required |
| email | Unique, required |
| password | Required (bcrypt hash, never returned) |
| role | Required, default `attendee`, must be `attendee` or `organizer` |
| created_at / updated_at | Auto timestamps |

### `events`

| Field | Constraints |
| --- | --- |
| id | Primary key |
| title, description, category, location | Required |
| date | Required (timestamp) |
| total_seats | Required, > 0 |
| available_seats | Required, `0 <= available_seats <= total_seats` |
| price | Required, >= 0, `NUMERIC(10,2)` |
| organizer_id | FK → `users.id`, required |
| created_at / updated_at | Auto timestamps |

### `bookings`

| Field | Constraints |
| --- | --- |
| id | Primary key |
| event_id | FK → `events.id`, required, `ON DELETE CASCADE` |
| attendee_id | FK → `users.id`, required |
| tickets_booked | Required, > 0 |
| total_price | Required, `NUMERIC(10,2)` = `tickets_booked * event.price` |
| status | Required, default `confirmed`, must be `confirmed` or `cancelled` |
| created_at / updated_at | Auto timestamps |

---

## Setup Instructions

### Prerequisites

- Node.js 22.x or 24.x
- PostgreSQL (local or hosted)
- npm

### Steps

```bash
# 1. Clone the repository
git clone <your-repository-url>
cd <project-folder>

# 2. Install dependencies
npm install

# 3. Create your environment file
cp .env.example .env
# then edit .env with your own values

# 4. Create the database tables
#    (tables are created automatically on startup, or run your SQL/migration script)

# 5. Run in development
npm run dev

# 6. Build and run in production
npm run build
npm start
```

The server starts on `http://localhost:<PORT>`.

---

## Environment Variables

Create a `.env` file in the project root (see `.env.example`):

```env
# Server
PORT=5000

# PostgreSQL connection string
DATABASE_URL=postgresql://username:password@localhost:5432/eventhive

# JWT
JWT_SECRET=your_super_secret_key
JWT_EXPIRES_IN=7d
```

| Variable | Description |
| --- | --- |
| `PORT` | Port the server listens on |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret used to sign / verify JWTs |
| `JWT_EXPIRES_IN` | Token lifetime (e.g. `7d`) |

---

## Authentication

- JWT payload: `{ "id": <user id>, "role": "<role>" }`
- Protected endpoints require the token in the `Authorization` header. Both formats are accepted:
  - `Authorization: Bearer <JWT_TOKEN>`
  - `Authorization: <JWT_TOKEN>`
- Missing, malformed, expired or invalid token → `401`
- Valid token but wrong role → `403`
- For routes with `:id`, the resource is checked first (`404`), then ownership / permission (`403`)

---

## Response Format

**Success**

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

**Error**

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

Business-rule failures return a clear message (e.g. `"Insufficient available seats for this event"`); the `errors` array is optional for them. Stack traces and raw SQL errors are never exposed.

### Status Codes

| Code | Meaning |
| --- | --- |
| 200 | Successful GET, PATCH, DELETE |
| 201 | Successful resource creation |
| 400 | Validation failure, invalid input, insufficient seats, event already passed, `total_seats` below tickets sold, deletion blocked by confirmed bookings |
| 401 | Missing, expired or invalid token |
| 403 | Insufficient role, organizer booking own event, accessing another user's resource |
| 404 | Resource not found |
| 409 | Duplicate email, or conflicting state (e.g. already cancelled booking) |
| 500 | Unexpected server / database failure |

---

## API Documentation

**Base URL:** `https://assignment-2-red-one.vercel.app`

| # | Method | Endpoint | Access |
| --- | --- | --- | --- |
| 1 | POST | `/api/v1/auth/signup` | Public |
| 2 | POST | `/api/v1/auth/login` | Public |
| 3 | POST | `/api/v1/events` | Organizer |
| 4 | GET | `/api/v1/events` | Public |
| 5 | GET | `/api/v1/events/:id` | Public |
| 6 | PATCH | `/api/v1/events/:id` | Organizer (owner) |
| 7 | DELETE | `/api/v1/events/:id` | Organizer (owner) |
| 8 | POST | `/api/v1/bookings` | Attendee / Organizer |
| 9 | GET | `/api/v1/bookings` | Authenticated |
| 10 | PATCH | `/api/v1/bookings/:id/cancel` | Authenticated (booking owner) |

---

### 🔹 Authentication Module

#### 1. User Registration

`POST /api/v1/auth/signup` — **Public**

`role` is optional and defaults to `attendee`. Only `attendee` and `organizer` are accepted.

**Request body**

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

**Success – 201 Created**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

**Errors:** `400` validation failure · `409` email already registered

---

#### 2. User Login

`POST /api/v1/auth/login` — **Public**

**Request body**

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

**Success – 200 OK**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

**Errors:** `400` validation failure · `401` invalid email or password (same message for both cases)

---

### 🔹 Events Module

#### 3. Create Event

`POST /api/v1/events` — **Protected (organizer only)**

**Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `Authorization: <JWT_TOKEN>`)

`organizer_id` is taken from the decoded JWT (`req.user.id`), never from the body. `available_seats` is initialized to `total_seats`.

**Request body**

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

**Success – 201 Created**

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Errors:** `400` validation failure · `401` missing/invalid token · `403` caller is not an organizer

---

#### 4. Get All Events

`GET /api/v1/events` — **Public**

Returns all events ordered by `created_at` descending (newest first). An empty result returns `200` with `"data": []`.

**Success – 200 OK**

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

> ⚠️ The optional `?search=` query parameter (case-insensitive partial match on title/description) is **not implemented** in this submission. See [Known Limitations](#known-limitations).

---

#### 5. Get Single Event by ID

`GET /api/v1/events/:id` — **Public**

**Success – 200 OK**

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Errors:** `400` invalid id · `404` event not found

---

#### 6. Update Event

`PATCH /api/v1/events/:id` — **Protected (organizer who created the event)**

**Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `Authorization: <JWT_TOKEN>`)

**Updatable fields:** `title`, `description`, `category`, `date`, `location`, `total_seats`, `price` (at least one required). Only the fields present in the body are changed.

**Seat adjustment rule:** when `total_seats` is updated, `available_seats = new_total_seats - sold`, where `sold` is the sum of `tickets_booked` of confirmed bookings. If the result would be negative, the request is rejected with `400`. If `total_seats` is not in the request, `available_seats` is unchanged.
*Example: 50 seats, 10 sold → updating `total_seats` to 60 gives `available_seats = 50`.*

Changing `price` affects only future bookings; existing bookings keep their original `total_price`.

**Request body**

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

**Success – 200 OK**

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```

**Errors:** `400` validation failure / empty body / `total_seats` below tickets sold · `401` · `403` not the owner · `404` event not found

---

#### 7. Delete Event

`DELETE /api/v1/events/:id` — **Protected (organizer who created the event)**

**Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `Authorization: <JWT_TOKEN>`)

If the event has any bookings with status `confirmed`, deletion is refused with `400`. Otherwise the event is deleted, and any remaining `cancelled` bookings are removed with it (cascade delete).

**Success – 200 OK**

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

**Errors:** `400` event has confirmed bookings · `401` · `403` not the owner · `404` event not found

---

### 🔹 Bookings Module

#### 8. Book Event Tickets

`POST /api/v1/bookings` — **Protected (attendee or organizer)**

**Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `Authorization: <JWT_TOKEN>`)

**Request body**

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

**Business rules**

1. Event not found → `404`
2. `event.organizer_id === req.user.id` → `403` (organizers cannot book their own events)
3. Event date already passed → `400`
4. `available_seats < tickets_booked` → `400` (insufficient seats)
5. `total_price = event.price * tickets_booked`
6. `available_seats` is decremented and the booking is inserted with status `confirmed`

**Success – 201 Created**

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

**Errors:** `400` validation failure / insufficient seats / event already passed · `401` · `403` organizer booking own event · `404` event not found

---

#### 9. Get User Bookings

`GET /api/v1/bookings` — **Protected (any authenticated user)**

**Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `Authorization: <JWT_TOKEN>`)

Returns only the bookings of `req.user.id`, newest first. An empty list returns `200` with `"data": []`.

**Success – 200 OK**

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

**Errors:** `401` missing/invalid token

---

#### 10. Cancel Booking

`PATCH /api/v1/bookings/:id/cancel` — **Protected (booking owner)**

**Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `Authorization: <JWT_TOKEN>`)

**Business rules**

1. Booking not found → `404`; booking belongs to another user → `403`
2. Booking already `cancelled` → `409`
3. Event date already passed → `400`
4. Booking status is set to `cancelled` and `tickets_booked` is added back to the event's `available_seats`

**Success – 200 OK**

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

**Errors:** `400` invalid id / event already passed · `401` · `403` booking belongs to another user · `404` booking not found · `409` already cancelled

---

## Business Rules Summary

- Passwords are hashed with bcrypt; the `password` field is never returned.
- `organizer_id` always comes from the JWT, never from the request body.
- All SQL uses parameterized queries (`pool.query(sql, [params])`); user input is never concatenated into SQL.
- `available_seats` always stays between `0` and `total_seats` (enforced by a CHECK constraint as well as application logic).
- Events with confirmed bookings cannot be deleted; cancelled bookings are cascade-deleted with their event.
- `updated_at` is refreshed on every update (event update, booking cancel, seat changes).

---

## Known Limitations

- The optional `search` query parameter on `GET /api/v1/events` (ILIKE on title/description) is not implemented yet; the endpoint currently returns all events, newest first.

---

## Links

- **Live Deployment:** https://assignment-2-red-one.vercel.app/
- **Interview Video:** https://drive.google.com/file/d/1m-GIQJLMRzeCNFffPHWAzb6fdK-o2cXO/view?usp=drive_link
