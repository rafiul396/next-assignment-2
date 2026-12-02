# EventHive – Event & Ticket Booking API

Backend REST API for managing community events and ticket bookings with seat-count inventory and role-based access (`attendee` / `organizer`).

- **Live Deployment:** https://assignment-2-red-one.vercel.app/
- **Interview Video:** https://drive.google.com/file/d/1m-GIQJLMRzeCNFffPHWAzb6fdK-o2cXO/view?usp=drive_link

## Tech Stack

- Node.js (LTS) + TypeScript (strict mode)
- Express.js 5 (modular, layered: route → controller → service → repository)
- PostgreSQL with native `pg` (Pool), parameterized raw SQL, no ORM
- NeonDB (serverless PostgreSQL hosting)
- bcrypt (password hashing)
- jsonwebtoken (JWT auth)

## Setup

```bash
git clone <your-repository-url>
cd <project-folder>
npm install
cp .env.example .env     # fill in your values
npm run dev              # development
npm run build && npm start   # production
```

### `.env.example`

```env
PORT=5000
DATABASE_URL=postgresql://username:password@localhost:5432/eventhive
JWT_SECRET=your_super_secret_key
JWT_EXPIRES_IN=7d
```

## Authentication

Protected endpoints expect the JWT token directly in the `Authorization` header:

```
Authorization: <JWT_TOKEN>
```

JWT payload: `{ "id": <user id>, "role": "<role>" }`. Missing/invalid/expired token → `401`, wrong role → `403`.

## Response Format

```json
{ "success": true, "message": "Operation description", "data": {} }
```

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

## API Endpoints

Base URL: `https://assignment-2-red-one.vercel.app`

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

### 1. Signup — `POST /api/v1/auth/signup`

`role` is optional (default `attendee`; allowed: `attendee`, `organizer`).

```json
{ "name": "Sarah Connor", "email": "sarah@eventhive.com", "password": "securePassword123", "role": "organizer" }
```

**201** – returns `id, name, email, role, created_at, updated_at` (no password).
**Errors:** `400` validation · `409` email already registered

### 2. Login — `POST /api/v1/auth/login`

```json
{ "email": "sarah@eventhive.com", "password": "securePassword123" }
```

**200** – returns `{ token, user: { id, name, email, role } }`.
**Errors:** `400` validation · `401` invalid email or password

### 3. Create Event — `POST /api/v1/events`

Organizer only. `organizer_id` comes from the JWT; `available_seats` starts equal to `total_seats`.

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

**201** – returns the created event (`price` as `"1500.00"`).
**Errors:** `400` validation · `401` · `403` not an organizer

### 4. Get All Events — `GET /api/v1/events`

Public. Returns all events, newest first (`created_at` DESC). Empty result → `200` with `"data": []`.

### 5. Get Event by ID — `GET /api/v1/events/:id`

Public. Returns the event plus `organizer: { id, name, email }`.
**Errors:** `400` invalid id · `404` event not found

### 6. Update Event — `PATCH /api/v1/events/:id`

Organizer who owns the event. Updatable: `title, description, category, date, location, total_seats, price` (at least one).

```json
{ "title": "TypeScript Masterclass", "total_seats": 60 }
```

When `total_seats` changes: `available_seats = new_total_seats - confirmed tickets sold` (negative → `400`).
**Errors:** `400` validation / empty body / seats below sold · `401` · `403` not owner · `404`

### 7. Delete Event — `DELETE /api/v1/events/:id`

Organizer who owns the event. Blocked with `400` if the event has confirmed bookings; cancelled bookings are cascade-deleted.
**200** – `{ "success": true, "message": "Event deleted successfully", "data": null }`
**Errors:** `400` has confirmed bookings · `401` · `403` · `404`

### 8. Book Tickets — `POST /api/v1/bookings`

```json
{ "event_id": 1, "tickets_booked": 2 }
```

Rules: event not found `404` → own event `403` → event date passed `400` → not enough seats `400`. `total_price = price × tickets_booked`; seats are decremented and the booking is saved as `confirmed`.
**201** – returns `id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`.

### 9. My Bookings — `GET /api/v1/bookings`

Returns only the logged-in user's bookings, newest first, each with a nested `event: { id, title, date, location }`. Empty → `200` with `"data": []`.
**Errors:** `401`

### 10. Cancel Booking — `PATCH /api/v1/bookings/:id/cancel`

Rules: not found `404` → not yours `403` → already cancelled `409` → event date passed `400`. Status becomes `cancelled` and `tickets_booked` is added back to `available_seats`.
**200** – returns the updated booking.
