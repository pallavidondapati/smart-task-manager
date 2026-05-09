# ⚡ TaskFlow — Smart Task Management System

A full-stack task management web application built with **Flask**, **PostgreSQL**, **WebSockets**, **Pandas/NumPy**, and a clean modern frontend.

---

## Features

- **Authentication** — Register, login, logout with hashed passwords (bcrypt)
- **Task CRUD** — Create, read, update, delete tasks with title, description, priority, status, and due date
- **Real-time WebSockets** — Live notifications when tasks are added/updated/deleted
- **Analytics Module** — Pandas & NumPy powered stats: completion rate, priority breakdown, 7-day trend, overdue count
- **Clean UI** — Dark-themed, responsive dashboard with modals, filters, and live search

---

## Tech Stack

| Layer       | Technology                          |
|-------------|-------------------------------------|
| Backend     | Python 3.10+, Flask 3.x             |
| Auth        | Flask-Login, Flask-Bcrypt           |
| Database    | PostgreSQL + SQLAlchemy ORM         |
| Analytics   | Pandas, NumPy                       |
| WebSockets  | Flask-SocketIO + Socket.IO (JS)     |
| Frontend    | HTML5, CSS3 (custom), Vanilla JS    |

---

## Project Structure

```
smart-task-manager/
├── app.py                  # App factory, WebSocket events
├── extensions.py           # db, bcrypt, login_manager instances
├── requirements.txt
├── schema.sql              # PostgreSQL schema
├── .env.example            # Environment variable template
├── models/
│   ├── user.py             # User model
│   └── task.py             # Task model
├── routes/
│   ├── auth.py             # Register / Login / Logout
│   ├── tasks.py            # Task CRUD REST APIs
│   └── analytics.py        # Analytics endpoint (Pandas/NumPy)
├── templates/
│   ├── base.html
│   ├── login.html
│   ├── register.html
│   └── dashboard.html
└── static/
    ├── css/style.css
    └── js/
        ├── main.js
        └── dashboard.js
```

---

## Setup Instructions

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/smart-task-manager.git
cd smart-task-manager
```

### 2. Create a Virtual Environment

```bash
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

### 4. Set Up PostgreSQL

```bash
# Start PostgreSQL and run the schema
psql -U postgres -f schema.sql
```

### 5. Configure Environment Variables

```bash
cp .env.example .env
# Edit .env and fill in your SECRET_KEY and DATABASE_URL
```

### 6. Run the Application

```bash
python app.py
```

Visit **http://localhost:5000** in your browser.

---

## REST API Reference

| Method | Endpoint                  | Auth | Description          |
|--------|---------------------------|------|----------------------|
| POST   | `/auth/register`          | ❌   | Register a new user  |
| POST   | `/auth/login`             | ❌   | Login                |
| GET    | `/auth/logout`            | ✅   | Logout               |
| GET    | `/api/tasks/`             | ✅   | Get all tasks        |
| POST   | `/api/tasks/`             | ✅   | Create a task        |
| GET    | `/api/tasks/<id>`         | ✅   | Get single task      |
| PUT    | `/api/tasks/<id>`         | ✅   | Update a task        |
| DELETE | `/api/tasks/<id>`         | ✅   | Delete a task        |
| GET    | `/api/analytics/summary`  | ✅   | Get analytics data   |

### Task Fields

```json
{
  "title": "Fix login bug",
  "description": "Session not persisting on Safari",
  "priority": "high",         // low | medium | high | critical
  "status": "in_progress",    // todo | in_progress | completed | cancelled
  "due_date": "2025-06-01T18:00:00"
}
```

---

## WebSocket Events

| Event          | Direction       | Payload                        |
|----------------|-----------------|--------------------------------|
| `connected`    | Server → Client | `{ message }`                  |
| `task_added`   | Server → Client | `{ message, task }`            |
| `task_updated` | Server → Client | `{ message, task }`            |
| `task_deleted` | Server → Client | `{ message, task_id }`         |

---

## Evaluation Coverage

| Criteria                | Covered |
|-------------------------|---------|
| Flask & REST APIs       | ✅ Full CRUD with validation |
| PostgreSQL Integration  | ✅ SQLAlchemy ORM, relational schema |
| Code Quality            | ✅ Blueprints, separation of concerns |
| Pandas & NumPy Usage    | ✅ Summary stats, trend analysis |
| WebSocket Feature       | ✅ Real-time task notifications |
| Frontend UI             | ✅ Responsive dark dashboard |

---

## Author

Built as part of the Python Development Internship Assignment — Sankar Group.
