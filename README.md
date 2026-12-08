# EventHive API

A modular REST API for community events and ticket bookings. Users can register as attendees or organizers; organizers manage their own events, while authenticated users can book tickets and manage their bookings.

## Project links

- **Live deployment URL:** https://event-hive-five-kohl.vercel.app
- **Interview video URL-1:** https://drive.google.com/file/d/1Gd3Gk9IvUPRJLtwesBG3lyDjxL2IxZIo/view
- **Interview video URL-1:** https://drive.google.com/file/d/1r2M-xy0UMEgFIQYq3vkzoUX8ykUowwNt/view

## Technology

- Node.js 22.x or 24.x
- TypeScript (strict mode)
- Express 5
- PostgreSQL with the `pg` Pool driver and parameterized SQL
- bcrypt password hashing and JWT authentication
- Zod request validation

## Setup

### Prerequisites

- Node.js 22 or later
- npm
- A PostgreSQL database

### Install and configure

```powershell
npm install
Copy-Item .env.example .env
```

Set the values in `.env`:

```dotenv
PORT=5000
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
```

The variable names are also listed in [`.env.example`](./.env.example). The server creates the `users`, `events`, and `bookings` tables when it starts.

### Run

```powershell
npm run dev
```

For a production build:

```powershell
npm run build
npm start
```

The default port is `5000` when `PORT` is not set. The API base path is `/api/v1`.

## Authentication

Signup and login are public. Protected endpoints require a JWT in the `Authorization` header. Both formats are accepted:

```http
Authorization: Bearer <JWT_TOKEN>
```

```http
Authorization: <JWT_TOKEN>
```

The JWT payload contains the user's `id` and `role`. Missing, malformed, expired, or invalid tokens return `401 Unauthorized`. A valid token without the required permission returns `403 Forbidden`.

## API reference

Unless noted otherwise, successful responses use:

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

Validation errors return `400` with a `Validation Error` message and an `errors` array. Business-rule errors include a clear message. Error responses do not expose stack traces or SQL details.

| #   | Method and endpoint                 | Access                    |
| --- | ----------------------------------- | ------------------------- |
| 1   | `POST /api/v1/auth/signup`          | Public                    |
| 2   | `POST /api/v1/auth/login`           | Public                    |
| 3   | `POST /api/v1/events`               | Organizer                 |
| 4   | `GET /api/v1/events`                | Public                    |
| 5   | `GET /api/v1/events/:id`            | Public                    |
| 6   | `PATCH /api/v1/events/:id`          | Authenticated event owner |
| 7   | `DELETE /api/v1/events/:id`         | Authenticated event owner |
| 8   | `POST /api/v1/bookings`             | Attendee or organizer     |
| 9   | `GET /api/v1/bookings`              | Any authenticated user    |
| 10  | `PATCH /api/v1/bookings/:id/cancel` | Booking owner             |

### 1. Register

`POST /api/v1/auth/signup`

Request body (`role` is optional and defaults to `attendee`):

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

Returns `201 Created` with message `"User registered successfully"`. `data` contains `id`, `name`, `email`, `role`, `created_at`, and `updated_at`; the password is never returned.

Errors: `400` invalid input; `409` email already registered.

### 2. Log in

`POST /api/v1/auth/login`

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

Returns `200 OK` with message `"Login successful"`. `data` contains a `token` and a `user` object with `id`, `name`, `email`, and `role`.

Errors: `400` invalid input; `401` invalid email or password (same message for either case).

### 3. Create an event

`POST /api/v1/events` — organizer JWT required.

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "A workshop about modular TypeScript design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500
}
```

Returns `201 Created` with message `"Event created successfully"`. `data` contains the event fields: `id`, `title`, `description`, `category`, `date`, `location`, `total_seats`, `available_seats`, `price`, `organizer_id`, `created_at`, and `updated_at`. `available_seats` is initialized to `total_seats`; `organizer_id` comes from the JWT, not the request.

Errors: `400` invalid input; `401` missing/invalid token; `403` caller is not an organizer.

### 4. List and search events

`GET /api/v1/events`

Optional query parameter:

```http
GET /api/v1/events?search=TypeScript
```

`search` performs a case-insensitive partial match against `title` or `description`. Without it, events are ordered newest first by `created_at`. Returns `200 OK` with message `"Events retrieved successfully"` and `data` as an array of event objects (the event fields listed in endpoint 3); no matches returns an empty array.

### 5. Get one event

`GET /api/v1/events/:id`

Returns `200 OK` with message `"Event retrieved successfully"`. `data` contains the event fields listed in endpoint 3 and an `organizer` object with `id`, `name`, and `email`.

Errors: `400` invalid ID; `404` event not found.

### 6. Update an event

`PATCH /api/v1/events/:id` — JWT required; only the organizer who created the event may update it.

Provide at least one updatable field:

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

Updatable fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, and `price`. Only supplied fields change. If `total_seats` changes, `available_seats` is recalculated as the new total minus confirmed tickets sold; a value below zero is rejected. A price change affects future bookings only.

Returns `200 OK` with message `"Event updated successfully"` and the updated event object.

Errors: `400` invalid/empty body or total seats below tickets sold; `401` missing/invalid token; `403` not the event owner; `404` event not found.

### 7. Delete an event

`DELETE /api/v1/events/:id` — JWT required; only the event owner may delete it.

An event with confirmed bookings cannot be deleted. Cancelled bookings are removed with their event.

Returns `200 OK`:

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

Errors: `400` confirmed bookings prevent deletion; `401` missing/invalid token; `403` not the event owner; `404` event not found.

### 8. Book event tickets

`POST /api/v1/bookings` — attendee or organizer JWT required.

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

Users cannot book their own event. The event must not have passed and must have enough available seats. The total price is calculated from the event's current price, and available seats are decremented.

Returns `201 Created` with message `"Tickets booked successfully"`. `data` contains `id`, `event_id`, `attendee_id`, `tickets_booked`, `total_price`, `status`, `created_at`, and `updated_at`; the initial status is `confirmed`.

Errors: `400` invalid input, event already passed, or insufficient seats; `401` missing/invalid token; `403` organizer booking their own event; `404` event not found.

### 9. Get the current user's bookings

`GET /api/v1/bookings` — any authenticated user.

Returns `200 OK` with message `"Bookings retrieved successfully"` and bookings for the authenticated user only, newest first. Each `data` item contains:

```json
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
```

An empty booking history returns `data: []`. Error: `401` missing/invalid token.

### 10. Cancel a booking

`PATCH /api/v1/bookings/:id/cancel` — JWT required; only the booking owner may cancel it. No request body is required.

The booking must still be confirmed and the event must not have passed. On cancellation, the booking status changes to `cancelled` and its seats are restored to the event.

Returns `200 OK` with message `"Booking cancelled successfully"`. `data` contains `id`, `event_id`, `attendee_id`, `tickets_booked`, `total_price`, `status`, `created_at`, and `updated_at`.

Errors: `400` invalid ID or event already passed; `401` missing/invalid token; `403` booking belongs to another user; `404` booking not found; `409` booking already cancelled.

## Data and validation rules

- User roles are `attendee` and `organizer`; new accounts default to `attendee`.
- Event `total_seats` must be greater than zero; `available_seats` stays between zero and `total_seats`.
- Event and booking prices use two decimal places and cannot be negative.
- Booking ticket counts must be greater than zero.
- Event and booking changes update their `updated_at` timestamps.
- All user-provided SQL values are passed as query parameters.
