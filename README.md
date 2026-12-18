# Jobflow — Smart Job Application & Placement Management System

A full-stack campus placement and job tracking platform built with **Django**, **Django REST Framework**, **JWT Authentication**, **MySQL** (with automatic **SQLite** fallback), **React (Vite)**, and **Tailwind CSS**.

---

## Features

### Student Portal
- **Jobflow Dashboard**: Summary stat cards (Total Applications Sent, Active Applications, Waiting for Interview, Offer Received), Upcoming Interview Schedule widget, segmented **Resume Strength Analyzer** ring, Latest Application Status table (with search, status filter, and pagination), and **Recommended Jobs** ranked by skill overlap.
- **Job Listings**: Search by title/company/skills, filter by location and job type, toggle skill-match recommendations, view full job details, and submit applications with confirmation.
- **My Applications**: Track application history with a visual status timeline (`Applied` → `Shortlisted` → `Selected` / `Rejected`).
- **Interview Schedule**: View upcoming and past placement tests and interviews (`Online` / `Offline`).
- **Profile & PDF Resume**: Edit academic details, skills, summary, experience, and education; upload/replace PDF resumes (validated PDF-only, max 2 MB); live rule-based Resume Strength score and improvement tips.
- **Real-Time Notifications**: Django signals automatically generate in-app notifications whenever an application status changes or an interview is scheduled.

### Placement Officer (Admin) Portal
- **Admin Dashboard**: Overview metrics and a **Recharts** bar chart of applications by status (`Applied`, `Shortlisted`, `Selected`, `Rejected`).
- **Manage Jobs**: Add, edit, activate/close, and delete job postings.
- **Applications Review**: Filter applications by job and status, view student PDF resumes, update application status via dropdown, and schedule interviews.
- **Students Directory**: Search students, inspect full profiles/resumes, and deactivate/reactivate student accounts.
- **Django Admin Backup**: Full ORM admin interface available at `/admin/`.

---

## Tech Stack

- **Backend**: Python 3.13, Django 5.2, Django REST Framework, `djangorestframework-simplejwt`, `django-cors-headers`, `django-filter`, `python-dotenv`
- **Database**: MySQL (`mysqlclient`) via `.env`, with automatic fallback to SQLite (`db.sqlite3`) when `MYSQL_*` variables are not configured
- **Frontend**: React 18 (Vite), Tailwind CSS v4, React Router v7, Axios, Recharts, Lucide React icons

---

## Project Structure

```text
├── backend/
│   ├── accounts/            # Custom User (student/admin), StudentProfile, JWT auth, permissions, resume scoring
│   ├── jobs/                # Job model, filters, student listings, skill recommendations, admin CRUD
│   ├── applications/        # Application, InterviewSchedule, dashboard summary, seed_demo command
│   ├── notifications/       # Notification model, Django signals, unread count APIs
│   ├── config/              # Django settings (MySQL + SQLite fallback) & root URLs
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/      # StudentLayout, AdminLayout, ProtectedRoute, ResumeStrengthRing, StatusBadge
│   │   ├── context/         # AuthContext, ToastContext
│   │   ├── pages/           # Login, Register, Student Dashboard & pages, Admin Panel pages
│   │   └── services/        # Axios instance with JWT refresh interceptor
│   ├── .env.example
│   └── package.json
├── postman/
│   └── Jobflow_Placement_System.postman_collection.json
├── .gitignore
└── README.md
```

---

## Environment Variables

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env`:

| Variable | Description | Default / Example |
|---|---|---|
| `SECRET_KEY` | Django secret key | `replace-with-a-strong-random-secret-key` |
| `DEBUG` | Enable debug mode | `True` |
| `ALLOWED_HOSTS` | Comma-separated allowed hosts | `localhost,127.0.0.1` |
| `MYSQL_DATABASE` | MySQL database name (omit for SQLite fallback) | `placement_db` |
| `MYSQL_USER` | MySQL username | `root` |
| `MYSQL_PASSWORD` | MySQL password | `your_mysql_password` |
| `MYSQL_HOST` | MySQL host | `127.0.0.1` |
| `MYSQL_PORT` | MySQL port | `3306` |
| `CORS_ALLOWED_ORIGINS` | Allowed frontend origins | `http://localhost:5173,http://127.0.0.1:5173` |

### Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env`:

| Variable | Description | Default |
|---|---|---|
| `VITE_API_BASE_URL` | Backend REST API base URL | `http://127.0.0.1:8000/api` |

---

## Setup & Run Instructions

### 1. Backend Setup
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt

# Optional: copy .env.example to .env and configure MySQL (otherwise SQLite is used)
copy .env.example .env

python manage.py migrate
python manage.py seed_demo
python manage.py runserver
```

### 2. Frontend Setup
```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## Demo Login Credentials (Created by `seed_demo`)

| Role | Username | Email | Password | Notes |
|---|---|---|---|---|
| **Placement Admin** | `admin` | `admin@jobflow.edu` | `AdminPass123!` | Also works in `/admin/` Django Admin |
| **Student 1** | `kusumapriya` | `kusumapriya@student.edu` | `PriyaPass123!` | Palvadi Kanya Kusuma Priya — full profile, PDF resume, all 4 statuses |
| **Student 2** | `maya` | `maya@student.edu` | `StudentPass123!` | Full profile, PDF resume, active applications |
| **Student 3** | `arjun` | `arjun@student.edu` | `StudentPass123!` | Partial profile (no resume yet — ideal for testing Resume Strength) |

---

## API Testing (Postman)
Import `postman/Jobflow_Placement_System.postman_collection.json` into Postman to test all `/api/` endpoints (Auth, Profile, Resume Upload, Jobs, Recommendations, Applications, Dashboard Summary, Resume Strength, Notifications, Interviews, and Admin CRUD).

---

## Running Automated Tests
```powershell
# Backend unit & API tests
cd backend
.\.venv\Scripts\python.exe manage.py test

# Frontend production build check
cd frontend
npm run build
```

---

## Screenshots
- **Student Dashboard**: *Add screenshot of `/dashboard` showing stat cards, schedule, resume strength ring, application status table, and recommended jobs.*
- **Job Listings & Apply Modal**: *Add screenshot of `/jobs`.*
- **Profile & Resume Strength Analyzer**: *Add screenshot of `/profile`.*
- **Placement Admin Panel**: *Add screenshot of `/admin` with Recharts bar chart.*
