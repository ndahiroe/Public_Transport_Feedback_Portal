# Public Transport Feedback Portal
**Student:** NDAHIRO Emmanuel | **Reg. No.:** 223017094 | **Project:** 62  
**Stack:** Supabase (PostgreSQL + Auth), Django REST Framework, Next.js.

## Live Demo
- **Frontend:** https://public-transport-feedback-portal.vercel.app
- **Backend API:** https://public-transport-feedback-portal.onrender.com/api/

## Features
- Passenger and admin roles.
- Routes list and route detail.
- Submit one rating (1–5 stars) per passenger, route and trip date.
- Server-side validation and duplicate prevention.
- Average rating per route analytics endpoint.
- Pagination and sorting for feedback.
- Supabase access-token verification by Django.
- Automated API tests and curl examples.

## Demo Credentials

| Role | Email | Password |
|---|---|---|
| Admin | ndahiroemmy965uel100@gmail.com | Admin1234! |

New accounts created via the sign-up screen default to the **passenger** role.

## 1. Requirements
- Python 3.11+
- Node.js 20+
- A Supabase project

## 2. Configure Supabase
1. Create a Supabase project.
2. Open **SQL Editor**, run `supabase/schema.sql`.
3. In **Authentication → Providers**, enable Email.
4. Create users through the app's sign-up screen.
5. Set a user's role to `admin` in the `profiles` table when required. New users default to `passenger`.

## 3. Configure Django API
```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env   # Windows; on macOS/Linux: cp .env.example .env
```
Set `DATABASE_URL` to the Supabase **Session pooler** or direct PostgreSQL connection string. Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` from Project Settings → API. Ensure the database connection is reachable from your machine.

```bash
python manage.py migrate
python manage.py runserver
```
API runs at `http://127.0.0.1:8000/api/`.

## 4. Configure Next.js
```bash
cd frontend
npm install
copy .env.local.example .env.local
npm run dev
```
Open `http://localhost:3000`. Set the same Supabase URL and anon key in `.env.local`. The Django API URL defaults to `http://127.0.0.1:8000/api`.

## 5. Main API endpoints
All endpoints are prefixed with `/api/`. Send `Authorization: Bearer <supabase_access_token>` for protected endpoints.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/routes/` | List routes (search, sort, pagination) |
| POST | `/routes/` | Create route (admin) |
| GET | `/routes/{id}/` | Route details |
| PATCH | `/routes/{id}/` | Update route (admin) |
| DELETE | `/routes/{id}/` | Delete route (admin) |
| GET | `/feedback/` | List feedback (pagination, sorting) |
| POST | `/feedback/` | Passenger submits feedback |
| GET | `/feedback/{id}/` | Feedback details |
| DELETE | `/feedback/{id}/` | Delete feedback (admin or owner) |
| GET | `/analytics/route-ratings/` | Average rating per route (admin) |
| GET | `/health/` | API health check |

### Feedback request JSON
```json
{
  "route": 1,
  "rating": 5,
  "comment": "The bus was clean and on time.",
  "trip_date": "2026-12-15"
}
```
The server derives `user_id` from the verified Supabase token; clients cannot choose another user's identity.

### Response examples
Success `201`:
```json
{"id": 1, "route": 1, "user_id": "SUPABASE-USER-UUID", "rating": 5,
 "comment": "The bus was clean and on time.", "trip_date": "2026-12-15"}
```
Invalid rating `400`:
```json
{"rating": ["Ensure this value is less than or equal to 5."]}
```
Missing route `404`:
```json
{"detail": "Not found."}
```
Duplicate feedback for same user, route and trip date `400`:
```json
{"non_field_errors": ["You have already submitted feedback for this route on this trip date."]}
```

## 6. Required curl tests
Replace `TOKEN` with a real Supabase access token and adjust the route ID/date as needed.

**Success**
```bash
curl -X POST http://127.0.0.1:8000/api/feedback/ \
  -H "Authorization: Bearer TOKEN" -H "Content-Type: application/json" \
  -d '{"route":1,"rating":5,"comment":"Good service","trip_date":"2026-12-15"}'
```
**Failure 1 – rating outside 1–5 (expected 400)**
```bash
curl -X POST http://127.0.0.1:8000/api/feedback/ \
  -H "Authorization: Bearer TOKEN" -H "Content-Type: application/json" \
  -d '{"route":1,"rating":9,"comment":"Invalid rating","trip_date":"2026-12-16"}'
```
**Failure 2 – repeat same route and date (expected 400)**
Run the success request twice with the same user, route and trip date.

## 7. Run tests
```bash
cd backend
python manage.py test
```

## 8. Important implementation notes
- Database constraints are enforced in PostgreSQL, not only in the browser.
- Django verifies the Supabase access token by calling Supabase Auth's `/auth/v1/user` endpoint.
- The user's role is read from the `profiles` table.
- The database uses a unique constraint on `(route, user_id, trip_date)` and a check constraint on `rating`.
- Configure CORS for the frontend origin before deployment.
- Never expose the Supabase service-role key in the browser. This project uses the public anon key in Next.js.
