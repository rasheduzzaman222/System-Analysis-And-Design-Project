# E-Hostel Management

A simple hostel management web app for a System Analysis & Design course. Built with Express.js and SQLite, featuring authentication, rooms, allocations, tickets, and payments.

## Features
- User registration/login (roles: admin, student)
- Admin dashboard with stats
- Rooms listing, admin can add/delete rooms
- Students request room allocations; admin approves/rejects
- Maintenance/complaint tickets with admin status updates
- Payments tracking per allocation

## Tech Stack
- Node.js + Express 5
- SQLite (via sqlite3)
- EJS templating, sessions
- Validation with Joi

## Getting Started
1) Copy environment vars
   - `cp .env.example .env` (on Windows: `copy .env.example .env`)
2) Install dependencies
   - `npm install`
3) Create database tables
   - `npm run migrate`
4) Seed admin user and sample rooms
   - `npm run seed`
5) Start the app
   - Development: `npm run dev`
   - Production: `npm start`

Then open http://localhost:3000

Default admin: admin@hostel.test / admin123

## Project Structure
- `src/server.js` – entry point
- `src/app.js` – routes/controllers
- `src/db/database.js` – SQLite wrapper
- `src/views/` – EJS templates
- `src/public/` – static assets
- `scripts/migrate.js` – creates tables
- `scripts/seed.js` – seeds admin + rooms
- `data/hostel.sqlite` – database file (auto-created)

## Course Documents
See `docs/` for requirements, diagrams, and API overview:
- `docs/requirements.md`
- `docs/design.md`
- `docs/api.md`
