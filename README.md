# Sweety – Blood Glucose Tracker

A small full-stack app where a person can register, log in, and record up to four blood
glucose readings per day. Each user only sees their own readings. A dashboard shows three
reports: the selected day, the current month to date, and the complete previous month.

Built with **React + Vite + JavaScript** on the front end and **Node.js + Express + PostgreSQL**
on the back end. No TypeScript, ORM, Redux, or extra frameworks.

---

## 1. Project overview

| Area | Choice |
| --- | --- |
| Front end | React 18, Vite 7, React Router 7, plain CSS |
| Back end | Node.js, Express 4, `pg`, `bcrypt`, `jsonwebtoken`, `dotenv` |
| Database | PostgreSQL |
| Tests | Jest + Supertest (backend integration tests against a real test database) |
| Authentication | JWT stored in an `HttpOnly`, `SameSite=Lax` cookie |
| Reading slots | Four fixed slots: morning (fasting), after breakfast, after lunch, after dinner |

The app is deliberately small: one user table, one reading table, plain SQL, and a single
React app with five screens.

---

## 2. Demo credentials

After running the seed script:

```text
Email:    demo@sweety.local
Password: Demo1234!
```

The seed creates this account and a set of readings for today, earlier in the current month,
and the previous month.

---

## 3. Features

- Register with name, email, and password.
- Log in and log out.
- Stay signed in across page reloads with a cookie-based session.
- Add, list, edit, and delete readings.
- Four fixed time slots per day, with one reading per slot and a maximum of four per day.
- Server-side validation with clear error messages.
- User isolation: every reading query is scoped to the logged-in user.
- Dashboard reports:
  - Daily report for the selected date.
  - Month-to-date report from the 1st of the selected month through the selected date.
  - Previous complete calendar month.
- Each report shows highest, lowest, average (one decimal place), and reading count.
- Responsive healthcare-style UI for desktop and mobile.
- Idempotent seed script with a demo account.
- Backend integration tests covering auth, CRUD, validation, isolation, and reports.

---

## 4. Tech stack

**Frontend**

- React 18
- Vite 7
- React Router 7
- Plain CSS (`src/styles.css`)
- `fetch` with `credentials: 'include'`

**Backend**

- Node.js
- Express 4
- PostgreSQL with the `pg` driver and parameterized SQL
- `bcrypt` (cost factor 10)
- `jsonwebtoken`
- `cookie-parser`, `cors`, `dotenv`
- Jest + Supertest for API tests

---

## 5. Screenshots

Desktop screenshots use a 1440 × 1000 viewport; mobile screenshots use a 390 × 844 viewport at
2× pixel density. All were captured against the seeded demo account.

| Screen | File |
| --- | --- |
| Login | [login.png](docs/screenshots/login.png) |
| Register | [register.png](docs/screenshots/register.png) |
| Dashboard with three reports | [dashboard.png](docs/screenshots/dashboard.png) |
| Readings table | [readings.png](docs/screenshots/readings.png) |
| Add reading | [add-reading.png](docs/screenshots/add-reading.png) |
| Add reading validation errors | [add-reading-validation.png](docs/screenshots/add-reading-validation.png) |
| Edit reading | [edit-reading.png](docs/screenshots/edit-reading.png) |
| Mobile dashboard | [dashboard-mobile.png](docs/screenshots/dashboard-mobile.png) |
| Mobile readings table | [readings-mobile.png](docs/screenshots/readings-mobile.png) |
| Mobile login | [login-mobile.png](docs/screenshots/login-mobile.png) |

![Dashboard](docs/screenshots/dashboard.png)

![Readings table](docs/screenshots/readings.png)

---

## 6. Project structure

```text
Sweety/
├── README.md
├── .gitignore
├── docs/
│   └── screenshots/
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── db/
│   │   ├── schema.sql
│   │   ├── apply-schema.js
│   │   └── seed.js
│   ├── src/
│   │   ├── app.js
│   │   ├── server.js
│   │   ├── config.js
│   │   ├── db.js
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── readingsController.js
│   │   │   └── reportsController.js
│   │   ├── middleware/
│   │   │   ├── auth.js
│   │   │   ├── csrf.js
│   │   │   └── errors.js
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── readings.js
│   │   │   └── reports.js
│   │   └── utils/
│   │       ├── asyncHandler.js
│   │       ├── cookies.js
│   │       ├── dates.js
│   │       └── validation.js
│   └── tests/
│       ├── auth.test.js
│       ├── readings.test.js
│       ├── reports.test.js
│       ├── helpers.js
│       └── setEnv.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── api.js
        ├── AuthContext.jsx
        ├── constants.js
        ├── styles.css
        ├── components/
        ├── pages/
        └── utils/
```

---

## 7. How it works

1. The React app starts and calls `GET /api/auth/me` to find out whether a valid session
   cookie exists.
2. Login or registration returns a signed JWT in an `HttpOnly` cookie. The browser sends it
   automatically on later API requests.
3. Every protected backend route reads the JWT, extracts the user ID, and includes
   `user_id = $n` in every reading query.
4. Creating or updating a reading runs inside a database transaction. The user row is locked
   first, so two simultaneous requests from the same user cannot both pass the "four readings
   per day" check.
5. Reports are calculated in SQL by selecting the readings in a date range and summarizing
   highest, lowest, average, and count.

The frontend and backend are separate dev servers:

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:4000`
- API prefix: `/api`

---

## 8. Database design

### `users`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `SERIAL` | Primary key |
| `name` | `VARCHAR(100)` | Required |
| `email` | `VARCHAR(255)` | Required, unique, stored lowercase |
| `password_hash` | `TEXT` | bcrypt hash |
| `created_at` | `TIMESTAMPTZ` | Defaults to `NOW()` |

### `readings`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `SERIAL` | Primary key |
| `user_id` | `INTEGER` | References `users(id)` with `ON DELETE CASCADE` |
| `reading_date` | `DATE` | Required |
| `slot` | `VARCHAR(30)` | One of the four fixed slots |
| `glucose_value` | `INTEGER` | Required |
| `created_at` | `TIMESTAMPTZ` | Defaults to `NOW()` |
| `updated_at` | `TIMESTAMPTZ` | Updated on edit |

Database constraints:

- `slot IN ('morning', 'after_breakfast', 'after_lunch', 'after_dinner')`
- `glucose_value BETWEEN 40 AND 600`
- `UNIQUE (user_id, reading_date, slot)`
- Index on `user_id`

PostgreSQL `DATE` values are parsed as `YYYY-MM-DD` strings so the calendar date does not shift
when converted to JSON.

---

## 9. Validation rules

### Reading rules (the five required rules)

1. **Glucose value is required.**
   `Please enter a glucose value.`
2. **Glucose value must be a whole number from 40 to 600 mg/dl.**
   `Value must be between 40 and 600 mg/dl.`
3. **A slot can only be used once per date.**
   `You already have an After lunch reading for this date.`
   (The message uses "a" for morning and "an" for the three after-* slots.)
4. **A user can add at most four readings per day.**
   `You can add only 4 readings per day.`
5. **The date cannot be in the future.**
   `Date cannot be in the future.`

Additional structural checks: a date must be present and valid, and the slot must be one of the
four fixed values.

The same rules run on create and update. On update, the reading being edited is excluded from
the daily count and duplicate-slot check.

### Authentication rules

- Name: required, 2–100 characters.
- Email: required, valid format, at most 255 characters.
- Password: required, at least 8 characters, at most 72 characters.
- Duplicate emails are rejected case-insensitively.

The frontend performs the same reading checks for fast feedback, but the backend is always the
source of truth.

---

## 10. Reports

| Report | Endpoint | Range |
| --- | --- | --- |
| Daily | `GET /api/reports/daily?date=YYYY-MM-DD` | The selected date |
| Month to date | `GET /api/reports/month-to-date?date=YYYY-MM-DD` | First day of that month → selected date |
| Previous month | `GET /api/reports/monthly?date=YYYY-MM-DD` | First → last day of the previous calendar month |

Each response includes:

```json
{
  "date": "2026-12-04",
  "range": { "start": "2026-12-01", "end": "2026-12-04" },
  "summary": { "highest": 158, "lowest": 104, "average": 131.5, "count": 8 }
}
```

The daily report also returns the day's `readings` array. When there is no data, the summary
values are `null` and `count` is `0`.

The selected date is sent from the dashboard's date picker and cannot be later than today.

---

## 11. API reference

All protected routes require the auth cookie. Errors use `{ "error": "message" }`.

### Auth

| Method | Path | Body | Success | Common errors |
| --- | --- | --- | --- | --- |
| `POST` | `/api/auth/register` | `{ name, email, password }` | `201 { user }` | `400`, `409` duplicate email |
| `POST` | `/api/auth/login` | `{ email, password }` | `200 { user }` | `400`, `401` invalid credentials |
| `GET` | `/api/auth/me` | – | `200 { user }` | `401` |
| `POST` | `/api/auth/logout` | – | `200 { message }` | – |

The public user object is `{ id, name, email, created_at }`; the password hash is never returned.

### Readings

| Method | Path | Body | Success |
| --- | --- | --- | --- |
| `GET` | `/api/readings` | – | `200 { readings }` |
| `POST` | `/api/readings` | `{ reading_date, slot, glucose_value }` | `201 { reading }` |
| `GET` | `/api/readings/:id` | – | `200 { reading }` |
| `PUT` | `/api/readings/:id` | `{ reading_date, slot, glucose_value }` | `200 { reading }` |
| `DELETE` | `/api/readings/:id` | – | `204` |

Reading errors: `400` validation, `404` not found or not owned by the user, `409` duplicate slot
or daily limit.

### Reports

| Method | Path | Query | Success |
| --- | --- | --- | --- |
| `GET` | `/api/reports/daily` | `date` (optional, defaults to today) | `200` |
| `GET` | `/api/reports/month-to-date` | `date` (optional) | `200` |
| `GET` | `/api/reports/monthly` | `date` (optional) | `200` |

An invalid date returns `400 { "error": "Please enter a valid date." }`.

### Health

`GET /api/health` → `200 { "status": "ok" }`

---

## 12. Authentication and security

- Passwords are hashed with **bcrypt** (cost 10) before storage.
- The JWT is signed with `JWT_SECRET` and expires after 7 days.
- The token is stored in an `HttpOnly` cookie, so JavaScript cannot read it.
- Cookie flags: `SameSite=Lax`, `Secure` in production, `Path=/`.
- Logout clears the cookie.
- `cors` only allows `CLIENT_URL` and sends credentials.
- State-changing requests are rejected when the `Origin` header does not match `CLIENT_URL`.
- All SQL uses parameterized queries.
- Every reading query includes the authenticated `user_id`.
- Request bodies are limited to 10 kB.
- Unexpected server errors return a generic message and are logged on the server.
- The test config refuses to run unless the test database name contains `test`.
- `403` is returned for blocked cross-origin writes.

The app does not include login rate limiting, email verification, password reset, or server-side
token revocation. Those are listed under limitations.

---

## 13. Local setup – prerequisites

- Node.js 18 or newer (developed with Node 22)
- npm
- PostgreSQL 14 or newer
- `psql` or pgAdmin to create databases

---

## 14. Environment variables

### Backend – `backend/.env`

Copy `backend/.env.example` to `backend/.env` and fill in real values.

| Variable | Purpose | Example |
| --- | --- | --- |
| `PORT` | API port | `4000` |
| `CLIENT_URL` | Allowed frontend origin | `http://localhost:5173` |
| `DATABASE_URL` | Development database | `postgresql://sweety_user:YOUR_PASSWORD@localhost:5432/sweety` |
| `TEST_DATABASE_URL` | Test database; the name must contain `test` | `postgresql://sweety_user:YOUR_PASSWORD@localhost:5432/sweety_test` |
| `JWT_SECRET` | Signing secret, at least 32 characters | a long random string |

```powershell
Copy-Item backend/.env.example backend/.env
```

Generate a secret in PowerShell if needed:

```powershell
[Convert]::ToBase64String((1..48 | ForEach-Object { Get-Random -Maximum 256 }))
```

### Frontend – `frontend/.env`

Copy `frontend/.env.example` to `frontend/.env`.

| Variable | Purpose | Example |
| --- | --- | --- |
| `VITE_API_URL` | Base URL of the API | `http://localhost:4000/api` |

```powershell
Copy-Item frontend/.env.example frontend/.env
```

`.env` files are gitignored; `.env.example` files are safe to commit.

---

## 15. Database setup

Create the role and both databases once. Run `psql` as a PostgreSQL superuser:

```sql
CREATE USER sweety_user WITH PASSWORD 'choose_a_password';
CREATE DATABASE sweety OWNER sweety_user;
CREATE DATABASE sweety_test OWNER sweety_user;
```

On Windows, for example:

```powershell
psql -U postgres
```

Then put the same password into `DATABASE_URL` and `TEST_DATABASE_URL` in `backend/.env`.

Apply the schema and seed the demo data:

```powershell
cd backend
npm install
npm run db:schema
npm run seed
```

`db/schema.sql` uses `CREATE TABLE IF NOT EXISTS`, so it is safe to run more than once. The seed
is idempotent too: it upserts the demo user and demo readings.

The seed creates:

- 4 readings for today,
- 2 readings for each earlier day (the 1st and 2nd) in the current month, when those dates are
  before today,
- 7 readings spread across the previous calendar month.

On a typical day, that is 15 demo readings.

---

## 16. Running the app

Use two terminals.

**Backend**

```powershell
cd backend
npm start
```

For automatic restarts during development:

```powershell
npm run dev
```

**Frontend**

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`, then log in with the demo credentials or register a new account.

Production build check:

```powershell
cd frontend
npm run build
npm run preview
```

---

## 17. Tests

The backend has 33 integration tests across 3 suites. They use Supertest against the real
Express app and a dedicated PostgreSQL test database.

```powershell
cd backend
npm test
```

Current result (verified on 4 December 2026):

```text
Test Suites: 3 passed, 3 total
Tests:       33 passed, 33 total
```

What is covered:

| Suite | Coverage |
| --- | --- |
| `auth.test.js` | Registration, bcrypt hashing, duplicate email, login, wrong password, `/me`, logout, protected routes, validation |
| `readings.test.js` | Create/list/get/update/delete, required value, range, integer rule, future date, invalid slot/date, duplicate slot message, daily limit, update edge cases, user isolation |
| `reports.test.js` | Daily report, one-decimal average, month-to-date, previous month, year boundary, leap year, empty reports, invalid date |

Important: `npm test` **truncates** the test tables. It refuses to run unless `TEST_DATABASE_URL`
points to a database whose name contains `test`. Never point it at the development database.

Frontend testing note: the UI was verified manually in a real browser (login, add, edit, delete,
validation, registration, isolation). No React component tests are included; the assignment's
required tests are the backend API tests.

---

## 18. Screenshot checklist

- [x] Login page
- [x] Register page
- [x] Dashboard with all three reports
- [x] Readings table
- [x] Add reading form
- [x] Add reading validation errors
- [x] Edit reading form
- [x] Mobile dashboard
- [x] Mobile readings table
- [x] Mobile login

Files live in [`docs/screenshots`](docs/screenshots).

---

## 19. Demo walkthrough checklist

Use this order for an interview demo:

1. Start PostgreSQL, the backend, and the frontend.
2. Open `http://localhost:5173` and show the login screen.
3. Log in as `demo@sweety.local` / `Demo1234!`.
4. Show the dashboard: daily, month-to-date, and previous-month cards with highest, lowest,
   average, and count.
5. Change the report date and show the reports update.
6. Open **Add reading**. Submit the empty form to show the required-value message.
7. Enter `700` to show the 40–600 range message.
8. Pick tomorrow to show `Date cannot be in the future.`
9. Add a valid reading. Then try the same date and slot again to show the duplicate-slot
   message.
10. Fill all four slots, then try a fifth to show `You can add only 4 readings per day.`
11. Edit a reading and save it.
12. Delete a reading and confirm the dialog.
13. Log out.
14. Register a new account and show that the dashboard is empty.
15. (Optional) Log back in as the demo user to show that the new account's data is isolated.
16. Run `cd backend && npm test` to show the 33 passing tests.

Tip: if step 10 is hard to demonstrate with today's data, use a different past date.

---

## 20. Assumptions

- One reading per time slot per day; four slots means at most four readings per day.
- Glucose values are whole numbers in mg/dl.
- "Previous month" means the complete calendar month before the selected date's month.
- "Month to date" starts on the 1st of the selected date's month and ends on the selected date.
- The selected report date cannot be in the future.
- Dates are handled in the server's local timezone.
- A user's email is unique and case-insensitive.
- Users manage only their own readings; there is no doctor/admin role.
- The frontend and backend run on the same machine during development.

---

## 21. Scope decisions

The assignment asked for a focused implementation, so the following are intentionally absent:

- TypeScript, Next.js, Redux
- MongoDB, Prisma, or any ORM
- Redis, queues, background workers
- Doctor/admin roles
- AI features
- Microservices or a complex layered architecture

The result is a small codebase that is easy to read, run, and explain.

---

## 22. Limitations and next steps

- No login rate limiting or account lockout.
- No refresh-token rotation or server-side token revocation.
- No email verification, password reset, or profile editing.
- No frontend automated tests yet.
- No pagination, because the four-per-day rule keeps data small.
- The schema is applied with an idempotent SQL file rather than a migration tool.
- `JWT_SECRET` rotation would log out all users.
- Date handling uses server-local time; a deployed app should choose an explicit timezone.

Reasonable next steps: add React Testing Library tests, rate limiting, a migration tool, and
explicit timezone handling.

---

## 23. Assignment requirements audit

| Requirement | Status |
| --- | --- |
| React + Vite + JavaScript | Done |
| React Router | Done |
| Plain CSS, responsive UI | Done |
| Node.js + Express | Done |
| PostgreSQL + `pg` | Done |
| bcrypt password hashing | Done |
| JWT/session auth | Done (JWT in HttpOnly cookie) |
| dotenv | Done |
| Registration, login, logout, `/me` | Done |
| User isolation | Done and tested |
| Reading CRUD | Done and tested |
| Four fixed slots | Done and tested |
| Five reading validation rules | Done and tested |
| Daily, month-to-date, previous-month reports | Done and tested |
| Seed script | Done |
| `.env.example` files | Done |
| Backend tests | 33 passing |
| README | This file |
| Screenshots | 10 images in `docs/screenshots` |
| Demo checklist | Section 19 |
| No forbidden stack choices | Confirmed |
