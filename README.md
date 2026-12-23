# UniEvents — University Event Management System

UniEvents provides separate Student, Organizer, and Admin interfaces. The Frontend communicates with the Django REST API; event, registration, attendance, user, and certificate records are loaded from the API rather than treated as local browser data.

## Requirements

- Python 3.10+
- Node.js (only for the optional JavaScript syntax check)
- The Python packages listed in `Backend/requirements.txt`
- VS Code Live Server (or another static web server)

## Run the API

Open a terminal in the project root and run:

```powershell
cd Backend
py -m venv .venv
.venv\Scripts\Activate.ps1
py -m pip install -r requirements.txt
py manage.py migrate
py manage.py runserver
```

The API base URL is `http://127.0.0.1:8000/api/accounts/`. The current project configuration uses SQLite at `Backend/db.sqlite3`.

The project archive includes two local test accounts in `Backend/db.sqlite3`:

| Role | Login email | Password |
|---|---|---|
| Organizer | `organizer@uniev.local` | `Organizer@12345` |
| Admin | `admin@uniev.local` | `Admin@12345` |

Your existing Student accounts are preserved. The test accounts are separate; do not change your Student account's role. If you create a fresh database or remove these accounts, run this command after migrations:

```powershell
py manage.py create_demo_accounts
```

The command creates the two demo users without resetting passwords for accounts that already exist. These credentials are for local testing only; change them before any deployment. The Admin Dashboard uses the `admin` profile role. `is_staff` is also enabled for the demo admin, but it is not a Django superuser.

## Run the Frontend

Open the `Frontend` folder in VS Code and launch `index.html` with Live Server. The configured CORS origins are `http://127.0.0.1:5500` and `http://localhost:5500`. If Live Server uses a different port, add that exact origin to `CORS_ALLOWED_ORIGINS` in `Backend/config/settings.py`.

Open the Frontend with Live Server. Sign in with the Student account for the student workflow, or use the demo credentials above for Organizer and Admin workflows. Login routes each account to its role-specific dashboard.

## Main workflows

- Students browse approved events, register, cancel registrations, and view issued certificates. Students do not print certificates.
- Organizers create and edit their events, which are submitted for Admin approval; they view participants and record attendance.
- Admins approve or reject pending events, manage users, issue certificates for attended participants, and print issued certificates.
- Venue search and map functionality is implemented in the Frontend using OpenStreetMap/Nominatim.

## API routes

All routes are under `/api/accounts/`: `register/`, `login/`, `events/`, `events/<id>/`, `events/<id>/approval/`, `registrations/`, `registrations/<id>/cancel/`, `events/<id>/attendance/`, `certificates/`, `registrations/<id>/certificate/`, `admin/users/`, `categories/`, and `notifications/`. Authenticated requests use DRF Token authentication.

## Checks

From the project root:

```powershell
node --check Frontend/JS/script.js
cd Backend
py manage.py check
py manage.py test event_accounts
```
