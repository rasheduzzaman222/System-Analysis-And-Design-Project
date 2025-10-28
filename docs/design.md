# Design and Diagrams

## System Context (Mermaid)
```mermaid
flowchart LR
  Student -->|Web UI| App[Express App]
  Admin -->|Web UI| App
  App --> DB[(SQLite Database)]
```

## ER Diagram (Mermaid)
```mermaid
erDiagram
  USERS ||--o{ ALLOCATIONS : has
  ROOMS ||--o{ ALLOCATIONS : contains
  ALLOCATIONS ||--o{ PAYMENTS : includes
  USERS ||--o{ TICKETS : submits

  USERS {
    int id PK
    string name
    string email UK
    string password_hash
    enum role
    datetime created_at
  }
  ROOMS {
    int id PK
    string number UK
    string type
    int capacity
    int occupied
    float price
    datetime created_at
  }
  ALLOCATIONS {
    int id PK
    int room_id FK
    int student_id FK
    date start_date
    date end_date
    enum status
    datetime created_at
  }
  PAYMENTS {
    int id PK
    int allocation_id FK
    float amount
    string method
    string reference
    datetime paid_at
  }
  TICKETS {
    int id PK
    int student_id FK
    string title
    string description
    enum status
    datetime created_at
    datetime updated_at
  }
```

## Key Use Cases
- Student registers and logs in
- Student views rooms and requests allocation
- Admin approves allocation and room occupancy increases
- Student records a payment for active allocation
- Student submits a ticket; Admin updates status

## Example Sequence (Allocation Approval)
```mermaid
sequenceDiagram
  participant S as Student
  participant A as Admin
  participant W as Web App
  participant DB as SQLite

  S->>W: POST /allocations (room_id)
  W->>DB: INSERT allocation (pending)
  A->>W: POST /admin/allocations/:id/approve
  W->>DB: UPDATE allocation to active; UPDATE room.occupied+1
  W-->>A: 302 redirect to /admin/allocations
```
