# Nefra SMS — Database Schema

PostgreSQL schema for the **Nefra School Management System** (Nefra SMS).  
The schema is SaaS-ready from day one and covers all four product phases.

---

## Table of Contents

1. [Schema Overview](#schema-overview)
2. [Module Groups](#module-groups)
3. [Design Decisions](#design-decisions)
4. [Tenant Isolation](#tenant-isolation)
5. [Extending for SaaS](#extending-for-saas)
6. [Running the Schema](#running-the-schema)

---

## Schema Overview

| Stat | Value |
|------|-------|
| Tables | 33 |
| Enum Types | 11 |
| Phases | 4 |
| Primary Key Type | UUID (`gen_random_uuid()`) |
| Soft-deleted Tables | `users`, `teachers`, `students` |

The schema is a single file — `schema.sql` — that can be run against a fresh
PostgreSQL 13+ database. No migration tool is required for the initial setup;
apply it once with `psql` or any compatible client.

---

## Module Groups

### SaaS / Tenant Layer

| Table | Purpose |
|-------|---------|
| `schools` | Root tenant record. Every school is one row. Holds subscription plan, status, and expiry. |

Every other table in the system (except global auth tables like `roles`) has a
`school_id` column that references `schools(id)`. This is the primary
multi-tenancy anchor.

---

### Auth & User Management

| Table | Purpose |
|-------|---------|
| `roles` | System-wide role definitions (`super_admin`, `teacher`, `student`, etc.) |
| `users` | All principals across all tenants. `school_id` is `NULL` for `super_admin`. |
| `refresh_tokens` | Stores hashed JWT refresh tokens. Supports revocation. |
| `password_reset_tokens` | Single-use tokens for password recovery flows. |
| `audit_logs` | Immutable event log with JSONB `old_values`/`new_values`. |

---

### School Setup

| Table | Purpose |
|-------|---------|
| `academic_years` | Annual cycles, e.g. `2026/2027`. One active per school. |
| `semesters` | Sub-periods within an academic year. |
| `grades` | Grade levels (Grade 1–12, etc.) with a numeric `level` for ordering. |
| `sections` | Named sections within a grade (Section A, B …) with optional capacity. |
| `subjects` | Curriculum subjects with optional short `code`. |

---

### Teacher Module *(Phase 1 — Staff Management)*

| Table | Purpose |
|-------|---------|
| `teachers` | Staff profile linked to a `users` row. Carries HR fields: qualification, employment date, specialization. Soft-deletable. |

---

### Student Module *(Phase 3 — Student/Parent Portal)*

| Table | Purpose |
|-------|---------|
| `students` | Core student record. `user_id` is `NULL` until the portal is activated. |
| `parents` | Guardian records. `user_id` is `NULL` until the portal is activated. |
| `student_parents` | Junction table linking students to one or more guardians, with an emergency-contact flag. |

---

### Class Management

| Table | Purpose |
|-------|---------|
| `classes` | A concrete class instance: links grade + section + academic year. Has a homeroom teacher. |
| `class_students` | Enrollment roster. Tracks transfer/promotion status per student. |
| `class_subjects` | Which teacher teaches which subject in which class and semester. |

---

### Attendance Module

| Table | Purpose |
|-------|---------|
| `attendance_sessions` | One session per class per date. `subject_id` is nullable — NULL means general/homeroom attendance. |
| `attendance_records` | Per-student status (`present`, `absent`, `late`, `excused`) within a session. |

---

### Examination & Marks *(Phase 2 — Academic System)*

| Table | Purpose |
|-------|---------|
| `exam_types` | Named categories with a `weight_percentage` (Quiz 10%, Final 50%, etc.). |
| `exams` | A specific exam event for a class/subject/semester. |
| `marks` | Individual student score. Stores raw marks; grade letter can be derived or stored directly. |

---

### Grading System

| Table | Purpose |
|-------|---------|
| `grading_scales` | A named scale configuration per school. |
| `grading_scale_ranges` | Grade bands (A = 90–100, B = 80–89 …) with optional GPA points. |

---

### Fees Module

| Table | Purpose |
|-------|---------|
| `fee_types` | Categories like Tuition, Registration, Transport. |
| `fee_structures` | The standard amount for a fee type per grade per academic year. |
| `student_fees` | Individual obligation. `balance` is a generated column (`amount_due − amount_paid`). |
| `payments` | Individual payment transactions. Receipt numbers are unique per school. |

---

### Communication

| Table | Purpose |
|-------|---------|
| `announcements` | Published messages with audience targeting and expiry. |
| `notifications` | Per-user in-app notifications with read/unread state. |

---

### Report Cards

| Table | Purpose |
|-------|---------|
| `report_cards` | Aggregated semester report with rank, averages, and teacher/principal comments. |
| `report_card_subjects` | Per-subject breakdown: marks, percentage, grade letter, teacher comment. |

---

## Design Decisions

### UUID Primary Keys
All PKs are `gen_random_uuid()`. This avoids sequential ID exposure, enables
distributed insert without coordination, and works naturally with ORMs that
generate IDs client-side.

### Enum Types as PostgreSQL Types
Domain enums (gender, subscription status, attendance status, etc.) are
declared as `CREATE TYPE … AS ENUM`. This enforces valid values at the DB level
and makes the schema self-documenting.

### Soft Deletes
`users`, `teachers`, and `students` have a `deleted_at` column. These records
must be preserved for historical attendance, marks, and financial data.  
Active-record queries should always include `WHERE deleted_at IS NULL`.
Partial indexes on `school_id` enforce this pattern at the index level.

### Generated Column for Balance
`student_fees.balance` is a `GENERATED ALWAYS AS (amount_due - amount_paid) STORED`
column. The database keeps it consistent automatically — no application code or
trigger needed.

### Immutable Audit Log
`audit_logs` has no `updated_at` column. Rows are append-only by convention.
The JSONB `old_values`/`new_values` fields allow flexible schema-agnostic
change capture without coupling the audit table to every other table's structure.

### Generic `updated_at` Trigger
A single `set_updated_at()` function is attached via a `DO` block to every
table that has an `updated_at` column. This keeps trigger boilerplate to one
place.

### Unique Constraints
Key uniqueness rules are enforced in the database:
- `users.email` — globally unique
- `students(school_id, student_id_number)` — unique per school
- `grades(school_id, level)` — no duplicate level within a school
- `class_subjects(class_id, subject_id, semester_id)` — no duplicate assignment
- `payments(school_id, receipt_number)` — no duplicate receipts

---

## Tenant Isolation

Every row in a tenant-scoped table carries `school_id`. The three layers of
isolation are:

### 1. Application Layer (minimum)
Every query in the API must include a `WHERE school_id = $current_school`
predicate. This is the simplest approach and works well for most deployments.

### 2. Row-Level Security (recommended for SaaS)
Enable RLS on PostgreSQL and create policies that automatically filter rows by
`school_id` based on the current session's `app.current_school_id` setting:

```sql
ALTER TABLE students ENABLE ROW LEVEL SECURITY;

CREATE POLICY students_school_isolation ON students
    USING (school_id = current_setting('app.current_school_id')::uuid);
```

Set the session variable in your connection pool before issuing queries:

```sql
SET LOCAL app.current_school_id = 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx';
```

### 3. Schema-per-Tenant (advanced, not required)
For extreme isolation requirements, each school could get its own PostgreSQL
schema. The current design supports this migration path — all FK references
within a school stay within that school's schema.

---

## Extending for SaaS

### Adding a New Feature Table
1. Include `school_id UUID NOT NULL REFERENCES schools(id)`.
2. Add `created_at` and `updated_at` timestamps.
3. Register the table name in the `set_updated_at` trigger block.
4. Add an RLS policy if you're using Row-Level Security.

### Subscription Enforcement
Use `schools.subscription_plan` and `schools.subscription_status` to gate
features at the API layer. Example middleware pseudo-code:

```
if school.subscription_status != 'active':
    raise PaymentRequired()
if feature requires 'enterprise' and school.subscription_plan != 'enterprise':
    raise FeatureNotAvailable()
```

### Adding New Roles
Insert into the `roles` table. The `role_name_enum` type must be updated
(`ALTER TYPE role_name_enum ADD VALUE 'new_role'`) before inserting.

### Multi-Currency / Localization
`payments.amount` and all fee columns use `DECIMAL(10,2)`. Add a
`currency_code CHAR(3)` column to `schools` and join it into fee/payment
queries as needed.

---

## Running the Schema

```bash
# Create the database
createdb nefra_sms

# Apply the schema
psql -d nefra_sms -f schema.sql
```

> Requires PostgreSQL 13 or later (for built-in `gen_random_uuid()`).  
> The `pgcrypto` extension is also created for compatibility with older patch
> levels that expose the function through the extension instead.
