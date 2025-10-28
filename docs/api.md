# API Overview

Base URL: http://localhost:3000

Note: This app primarily renders server-side pages. These routes are useful for testing and documentation.

## Auth
- GET /login – login page
- POST /login – body: { email, password }
- POST /logout
- GET /register – registration page
- POST /register – body: { name, email, password }

## Dashboard
- GET /dashboard – student/admin dashboards

## Rooms
- GET /rooms – list rooms
- POST /rooms – admin only, body: { number, type, capacity, price }
- POST /rooms/:id/delete – admin only

## Allocations
- POST /allocations – student, body: { room_id }
- GET /admin/allocations – admin list pending
- POST /admin/allocations/:id/approve – admin
- POST /admin/allocations/:id/reject – admin
- GET /my/allocations – student list

## Tickets
- GET /tickets – student list own; admin list all
- POST /tickets – student, body: { title, description }
- POST /tickets/:id/:action – admin, action in [open|in_progress|closed]

## Payments
- GET /payments – student list own; admin list all
- POST /payments – student/admin
  - student body: { allocation_id (must belong to student), amount, method?, reference? }
  - admin body: { allocation_id, amount, method?, reference? }
