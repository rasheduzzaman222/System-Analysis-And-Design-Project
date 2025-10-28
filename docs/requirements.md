# Requirements Specification

## Problem Statement
Hostel administration needs a simple system to manage rooms, student allocations, payments, and maintenance tickets.

## Stakeholders
- Admin/Warden
- Students

## Functional Requirements
- Users can register, login, and logout.
- Admin can create/delete rooms and see dashboard stats.
- Students can view rooms and request allocations.
- Admin can approve/reject allocation requests and activate allocations.
- Students and Admin can view payments; students can add a payment for their allocation.
- Students can create maintenance/complaint tickets; Admin can update ticket status.

## Non-Functional Requirements
- Usability: Simple web UI with minimal training.
- Reliability: Data stored in SQLite db file; migrations create required tables.
- Security: Passwords hashed; sessions for auth; role-based authorization.
- Performance: Handles typical class demo data (<10k rows) comfortably.
- Portability: Runs on Windows/Mac/Linux with Node.js.

## Data Entities (High-level)
- User(id, name, email, password_hash, role, created_at)
- Room(id, number, type, capacity, occupied, price, created_at)
- Allocation(id, room_id, student_id, start_date, end_date, status, created_at)
- Payment(id, allocation_id, amount, method, reference, paid_at)
- Ticket(id, student_id, title, description, status, created_at, updated_at)
