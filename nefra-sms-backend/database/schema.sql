-- =============================================================================
-- Nefra SMS — School Management System
-- PostgreSQL Database Schema
-- =============================================================================
--
-- DESIGN PHILOSOPHY
-- -----------------
-- 1. SaaS-Ready / Multi-Tenant:
--      Every tenant-scoped table carries a `school_id` UUID foreign key that
--      references the `schools` table.  Row-Level Security (RLS) policies can
--      be layered on top so that each school sees only its own data.
--
-- 2. UUID Primary Keys:
--      All tables use gen_random_uuid() as the default PK value, avoiding
--      sequential ID leakage and enabling distributed inserts without
--      coordination.
--
-- 3. Soft Deletes:
--      Tables where records must be retained for audit/historical purposes
--      (users, teachers, students) include a `deleted_at` timestamp.
--      Active records always have deleted_at IS NULL.
--
-- 4. Timestamps:
--      Every table has created_at (immutable) and updated_at (maintained by
--      a trigger or the application layer).  Append-only tables (tokens, logs)
--      omit updated_at intentionally.
--
-- 5. Enum Types:
--      Shared enumerated domains are declared as PostgreSQL TYPE objects so
--      that constraints are enforced at the database level.
--
-- 6. JSONB Audit Trail:
--      The audit_logs table stores old_values / new_values as JSONB for a
--      flexible, schema-agnostic change history.
--
-- Phases covered:
--   Phase 1 — Staff Management
--   Phase 2 — Academic System
--   Phase 3 — Student / Parent Portal
--   Phase 4 — Multi-Tenant SaaS
--
-- =============================================================================

-- Enable pgcrypto for gen_random_uuid() on older PostgreSQL versions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================================================
-- ENUM TYPES
-- =============================================================================

CREATE TYPE subscription_plan_enum    AS ENUM ('basic', 'professional', 'enterprise');
CREATE TYPE subscription_status_enum  AS ENUM ('active', 'inactive', 'trial', 'suspended');
CREATE TYPE role_name_enum            AS ENUM ('super_admin', 'school_admin', 'principal', 'registrar', 'teacher', 'accountant', 'student', 'parent');
CREATE TYPE gender_enum               AS ENUM ('male', 'female');
CREATE TYPE student_status_enum       AS ENUM ('active', 'transferred', 'graduated', 'withdrawn');
CREATE TYPE class_student_status_enum AS ENUM ('active', 'transferred', 'promoted');
CREATE TYPE attendance_status_enum    AS ENUM ('present', 'absent', 'late', 'excused');
CREATE TYPE fee_status_enum           AS ENUM ('unpaid', 'partial', 'paid', 'waived');
CREATE TYPE payment_method_enum       AS ENUM ('cash', 'bank_transfer', 'mobile_money', 'cheque');
CREATE TYPE target_audience_enum      AS ENUM ('all', 'teachers', 'students', 'parents', 'staff');
CREATE TYPE relationship_enum         AS ENUM ('father', 'mother', 'guardian');


-- =============================================================================
-- SAAS / TENANT LAYER
-- =============================================================================

-- schools — root tenant record; every scoped table references this
CREATE TABLE schools (
    id                      UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    name                    VARCHAR(255) NOT NULL,
    logo_url                VARCHAR(500),
    address                 TEXT,
    phone                   VARCHAR(50),
    email                   VARCHAR(255) NOT NULL,
    website                 VARCHAR(255),
    subscription_plan       subscription_plan_enum   NOT NULL DEFAULT 'basic',
    subscription_status     subscription_status_enum NOT NULL DEFAULT 'trial',
    subscription_expires_at TIMESTAMP WITH TIME ZONE,
    is_active               BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at              TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- AUTH & USER MANAGEMENT
-- =============================================================================

-- roles — system-wide role definitions (not per-school)
CREATE TABLE roles (
    id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    name        role_name_enum NOT NULL UNIQUE,
    description TEXT,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- users — all system principals; super_admin has school_id = NULL
CREATE TABLE users (
    id                UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id         UUID         REFERENCES schools(id) ON DELETE RESTRICT,
    role_id           UUID         NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
    first_name        VARCHAR(100) NOT NULL,
    last_name         VARCHAR(100) NOT NULL,
    email             VARCHAR(255) NOT NULL UNIQUE,
    phone             VARCHAR(50),
    password_hash     VARCHAR(255) NOT NULL,
    profile_photo_url VARCHAR(500),
    gender            gender_enum  NOT NULL,
    is_active         BOOLEAN      NOT NULL DEFAULT TRUE,
    last_login_at     TIMESTAMP WITH TIME ZONE,
    created_at        TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    deleted_at        TIMESTAMP WITH TIME ZONE          -- soft delete
);

-- refresh_tokens — JWT refresh token store
CREATE TABLE refresh_tokens (
    id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash  VARCHAR(255) NOT NULL,
    expires_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    is_revoked  BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- password_reset_tokens — one-time password reset links
CREATE TABLE password_reset_tokens (
    id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash  VARCHAR(255) NOT NULL,
    expires_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    is_used     BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- audit_logs — immutable change history; no updated_at by design
CREATE TABLE audit_logs (
    id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id   UUID         REFERENCES schools(id) ON DELETE SET NULL,
    user_id     UUID         REFERENCES users(id)   ON DELETE SET NULL,
    action      VARCHAR(100) NOT NULL,   -- e.g. 'CREATE_STUDENT'
    entity_type VARCHAR(100) NOT NULL,   -- e.g. 'student'
    entity_id   UUID,
    old_values  JSONB,
    new_values  JSONB,
    ip_address  VARCHAR(45),             -- supports IPv6
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);


-- =============================================================================
-- SCHOOL SETUP MODULE
-- =============================================================================

-- academic_years — e.g. '2026/2027'; only one should be active per school
CREATE TABLE academic_years (
    id         UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id  UUID         NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    name       VARCHAR(50)  NOT NULL,       -- e.g. '2026/2027'
    start_date DATE         NOT NULL,
    end_date   DATE         NOT NULL,
    is_active  BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_academic_year_name_school UNIQUE (school_id, name)
);

-- semesters — subdivisions within an academic year
CREATE TABLE semesters (
    id               UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id        UUID         NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    academic_year_id UUID         NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
    name             VARCHAR(100) NOT NULL,  -- e.g. 'Semester 1'
    start_date       DATE         NOT NULL,
    end_date         DATE         NOT NULL,
    is_active        BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- grades — e.g. 'Grade 8'; level used for numeric ordering
CREATE TABLE grades (
    id         UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id  UUID         NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    name       VARCHAR(100) NOT NULL,
    level      INTEGER      NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_grade_level_school UNIQUE (school_id, level)
);

-- sections — e.g. 'Section A' within a grade
CREATE TABLE sections (
    id         UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id  UUID         NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    grade_id   UUID         NOT NULL REFERENCES grades(id) ON DELETE CASCADE,
    name       VARCHAR(50)  NOT NULL,
    capacity   INTEGER,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_section_name_grade UNIQUE (grade_id, name)
);

-- subjects — curriculum subjects per school
CREATE TABLE subjects (
    id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id   UUID         NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    name        VARCHAR(150) NOT NULL,
    code        VARCHAR(20),
    description TEXT,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_subject_code_school UNIQUE (school_id, code)
);


-- =============================================================================
-- TEACHER MODULE (Phase 1 — Staff Management)
-- =============================================================================

-- teachers — staff profile; linked to a users record
CREATE TABLE teachers (
    id              UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id       UUID         NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    user_id         UUID         NOT NULL REFERENCES users(id)   ON DELETE RESTRICT,
    employee_id     VARCHAR(50),            -- school-assigned staff ID
    qualification   VARCHAR(255),
    specialization  VARCHAR(255),
    employment_date DATE,
    address         TEXT,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMP WITH TIME ZONE,           -- soft delete
    CONSTRAINT uq_teacher_user_school UNIQUE (school_id, user_id)
);

-- =============================================================================
-- STUDENT MODULE (Phase 3 — Student/Parent Portal)
-- =============================================================================

-- students — core student record; user_id populated once portal is enabled
CREATE TABLE students (
    id                UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id         UUID         NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    user_id           UUID         REFERENCES users(id) ON DELETE SET NULL,  -- portal login
    student_id_number VARCHAR(50)  NOT NULL,
    first_name        VARCHAR(100) NOT NULL,
    last_name         VARCHAR(100) NOT NULL,
    gender            gender_enum  NOT NULL,
    date_of_birth     DATE         NOT NULL,
    photo_url         VARCHAR(500),
    address           TEXT,
    enrollment_date   DATE         NOT NULL,
    status            student_status_enum NOT NULL DEFAULT 'active',
    created_at        TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    deleted_at        TIMESTAMP WITH TIME ZONE,           -- soft delete
    CONSTRAINT uq_student_id_number_school UNIQUE (school_id, student_id_number)
);

-- parents — guardian records; user_id populated once portal is enabled
CREATE TABLE parents (
    id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id    UUID         NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    user_id      UUID         REFERENCES users(id) ON DELETE SET NULL,  -- portal login
    first_name   VARCHAR(100) NOT NULL,
    last_name    VARCHAR(100) NOT NULL,
    phone        VARCHAR(50)  NOT NULL,
    email        VARCHAR(255),
    address      TEXT,
    relationship relationship_enum NOT NULL,
    created_at   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- student_parents — many-to-many: a student can have multiple guardians
CREATE TABLE student_parents (
    id                   UUID     PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id           UUID     NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    parent_id            UUID     NOT NULL REFERENCES parents(id)  ON DELETE CASCADE,
    is_emergency_contact BOOLEAN  NOT NULL DEFAULT FALSE,
    created_at           TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_student_parent UNIQUE (student_id, parent_id)
);


-- =============================================================================
-- CLASS MANAGEMENT MODULE
-- =============================================================================

-- classes — a concrete class instance per academic year (e.g. 'Grade 8A 2026')
CREATE TABLE classes (
    id                  UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id           UUID         NOT NULL REFERENCES schools(id)        ON DELETE CASCADE,
    academic_year_id    UUID         NOT NULL REFERENCES academic_years(id)  ON DELETE RESTRICT,
    grade_id            UUID         NOT NULL REFERENCES grades(id)          ON DELETE RESTRICT,
    section_id          UUID         NOT NULL REFERENCES sections(id)        ON DELETE RESTRICT,
    name                VARCHAR(150) NOT NULL,   -- e.g. 'Grade 8A'
    homeroom_teacher_id UUID         REFERENCES teachers(id) ON DELETE SET NULL,
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_class_section_year UNIQUE (school_id, academic_year_id, section_id)
);

-- class_students — enrolment roster for a class
CREATE TABLE class_students (
    id              UUID                    PRIMARY KEY DEFAULT gen_random_uuid(),
    class_id        UUID                    NOT NULL REFERENCES classes(id)  ON DELETE CASCADE,
    student_id      UUID                    NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    enrollment_date DATE                    NOT NULL,
    status          class_student_status_enum NOT NULL DEFAULT 'active',
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_class_student UNIQUE (class_id, student_id)
);

-- class_subjects — which teacher teaches which subject in which class/semester
CREATE TABLE class_subjects (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    class_id    UUID NOT NULL REFERENCES classes(id)   ON DELETE CASCADE,
    subject_id  UUID NOT NULL REFERENCES subjects(id)  ON DELETE RESTRICT,
    teacher_id  UUID NOT NULL REFERENCES teachers(id)  ON DELETE RESTRICT,
    semester_id UUID NOT NULL REFERENCES semesters(id) ON DELETE RESTRICT,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_class_subject_semester UNIQUE (class_id, subject_id, semester_id)
);


-- =============================================================================
-- ATTENDANCE MODULE
-- =============================================================================

-- attendance_sessions — one session per class per date (optionally per subject)
CREATE TABLE attendance_sessions (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id   UUID NOT NULL REFERENCES schools(id)    ON DELETE CASCADE,
    class_id    UUID NOT NULL REFERENCES classes(id)    ON DELETE CASCADE,
    subject_id  UUID          REFERENCES subjects(id)   ON DELETE SET NULL,  -- NULL = homeroom
    teacher_id  UUID NOT NULL REFERENCES teachers(id)   ON DELETE RESTRICT,
    semester_id UUID NOT NULL REFERENCES semesters(id)  ON DELETE RESTRICT,
    date        DATE NOT NULL,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_attendance_session UNIQUE (class_id, subject_id, date)
);

-- attendance_records — per-student attendance status within a session
CREATE TABLE attendance_records (
    id                    UUID                   PRIMARY KEY DEFAULT gen_random_uuid(),
    attendance_session_id UUID                   NOT NULL REFERENCES attendance_sessions(id) ON DELETE CASCADE,
    student_id            UUID                   NOT NULL REFERENCES students(id)            ON DELETE CASCADE,
    status                attendance_status_enum NOT NULL,
    note                  TEXT,
    created_at            TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_attendance_record UNIQUE (attendance_session_id, student_id)
);


-- =============================================================================
-- EXAMINATION & MARKS MODULE (Phase 2 — Academic System)
-- =============================================================================

-- exam_types — defines categories like Quiz, Mid Exam, Final Exam with weights
CREATE TABLE exam_types (
    id                UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id         UUID           NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    name              VARCHAR(100)   NOT NULL,
    weight_percentage DECIMAL(5,2)   NOT NULL CHECK (weight_percentage >= 0 AND weight_percentage <= 100),
    created_at        TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_exam_type_name_school UNIQUE (school_id, name)
);

-- exams — a specific exam instance for a class / subject / semester
CREATE TABLE exams (
    id           UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id    UUID           NOT NULL REFERENCES schools(id)    ON DELETE CASCADE,
    class_id     UUID           NOT NULL REFERENCES classes(id)    ON DELETE CASCADE,
    subject_id   UUID           NOT NULL REFERENCES subjects(id)   ON DELETE RESTRICT,
    exam_type_id UUID           NOT NULL REFERENCES exam_types(id) ON DELETE RESTRICT,
    semester_id  UUID           NOT NULL REFERENCES semesters(id)  ON DELETE RESTRICT,
    name         VARCHAR(200)   NOT NULL,   -- e.g. 'Mid Exam — Semester 1'
    total_marks  DECIMAL(5,2)   NOT NULL CHECK (total_marks > 0),
    exam_date    DATE,
    created_at   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- marks — individual student score for an exam
CREATE TABLE marks (
    id             UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_id        UUID         NOT NULL REFERENCES exams(id)    ON DELETE CASCADE,
    student_id     UUID         NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    marks_obtained DECIMAL(5,2) NOT NULL CHECK (marks_obtained >= 0),
    grade_letter   VARCHAR(5),
    remarks        TEXT,
    entered_by     UUID         NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at     TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_mark_exam_student UNIQUE (exam_id, student_id)
);

-- =============================================================================
-- GRADING SYSTEM
-- =============================================================================

-- grading_scales — named scales (a school may have multiple, one active at a time)
CREATE TABLE grading_scales (
    id         UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id  UUID         NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    name       VARCHAR(150) NOT NULL,
    is_active  BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- grading_scale_ranges — individual bands within a grading scale
CREATE TABLE grading_scale_ranges (
    id               UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    grading_scale_id UUID         NOT NULL REFERENCES grading_scales(id) ON DELETE CASCADE,
    grade_letter     VARCHAR(5)   NOT NULL,
    min_percentage   DECIMAL(5,2) NOT NULL CHECK (min_percentage >= 0),
    max_percentage   DECIMAL(5,2) NOT NULL CHECK (max_percentage <= 100),
    gpa_point        DECIMAL(3,2),
    description      VARCHAR(100),  -- e.g. 'Excellent', 'Very Good'
    created_at       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_grade_range CHECK (min_percentage <= max_percentage)
);


-- =============================================================================
-- FEES MODULE
-- =============================================================================

-- fee_types — categories of fees, e.g. Tuition, Registration, Transport
CREATE TABLE fee_types (
    id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id   UUID         NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    name        VARCHAR(150) NOT NULL,
    description TEXT,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_fee_type_name_school UNIQUE (school_id, name)
);

-- fee_structures — the amount charged for a fee_type per grade per academic year
CREATE TABLE fee_structures (
    id               UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id        UUID           NOT NULL REFERENCES schools(id)        ON DELETE CASCADE,
    academic_year_id UUID           NOT NULL REFERENCES academic_years(id) ON DELETE RESTRICT,
    grade_id         UUID           NOT NULL REFERENCES grades(id)         ON DELETE RESTRICT,
    fee_type_id      UUID           NOT NULL REFERENCES fee_types(id)      ON DELETE RESTRICT,
    amount           DECIMAL(10,2)  NOT NULL CHECK (amount >= 0),
    due_date         DATE,
    created_at       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_fee_structure UNIQUE (school_id, academic_year_id, grade_id, fee_type_id)
);

-- student_fees — the fee obligation assigned to an individual student
CREATE TABLE student_fees (
    id                UUID              PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id         UUID              NOT NULL REFERENCES schools(id)        ON DELETE CASCADE,
    student_id        UUID              NOT NULL REFERENCES students(id)       ON DELETE CASCADE,
    fee_structure_id  UUID              NOT NULL REFERENCES fee_structures(id) ON DELETE RESTRICT,
    amount_due        DECIMAL(10,2)     NOT NULL CHECK (amount_due >= 0),
    amount_paid       DECIMAL(10,2)     NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),
    balance           DECIMAL(10,2)     GENERATED ALWAYS AS (amount_due - amount_paid) STORED,
    status            fee_status_enum   NOT NULL DEFAULT 'unpaid',
    due_date          DATE,
    created_at        TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- payments — individual payment transactions against a student_fee
CREATE TABLE payments (
    id              UUID                PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id       UUID                NOT NULL REFERENCES schools(id)      ON DELETE CASCADE,
    student_fee_id  UUID                NOT NULL REFERENCES student_fees(id) ON DELETE RESTRICT,
    student_id      UUID                NOT NULL REFERENCES students(id)     ON DELETE RESTRICT,
    amount          DECIMAL(10,2)       NOT NULL CHECK (amount > 0),
    payment_method  payment_method_enum NOT NULL,
    payment_date    DATE                NOT NULL,
    receipt_number  VARCHAR(100)        NOT NULL,
    recorded_by     UUID                NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    notes           TEXT,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_receipt_number_school UNIQUE (school_id, receipt_number)
);


-- =============================================================================
-- ANNOUNCEMENTS & COMMUNICATION
-- =============================================================================

-- announcements — school-wide or audience-targeted messages
CREATE TABLE announcements (
    id              UUID                  PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id       UUID                  NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    created_by      UUID                  NOT NULL REFERENCES users(id)   ON DELETE RESTRICT,
    title           VARCHAR(255)          NOT NULL,
    content         TEXT                  NOT NULL,
    target_audience target_audience_enum  NOT NULL DEFAULT 'all',
    is_published    BOOLEAN               NOT NULL DEFAULT FALSE,
    published_at    TIMESTAMP WITH TIME ZONE,
    expires_at      TIMESTAMP WITH TIME ZONE,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- notifications — per-user in-app notifications
CREATE TABLE notifications (
    id         UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id  UUID         NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    user_id    UUID         NOT NULL REFERENCES users(id)   ON DELETE CASCADE,
    title      VARCHAR(255) NOT NULL,
    message    TEXT         NOT NULL,
    type       VARCHAR(50)  NOT NULL,  -- 'announcement', 'fee_reminder', 'attendance_alert', etc.
    is_read    BOOLEAN      NOT NULL DEFAULT FALSE,
    read_at    TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- REPORT CARDS
-- =============================================================================

-- report_cards — aggregated end-of-semester/year student report
CREATE TABLE report_cards (
    id                       UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id                UUID         NOT NULL REFERENCES schools(id)        ON DELETE CASCADE,
    student_id               UUID         NOT NULL REFERENCES students(id)       ON DELETE CASCADE,
    class_id                 UUID         NOT NULL REFERENCES classes(id)        ON DELETE RESTRICT,
    semester_id              UUID         NOT NULL REFERENCES semesters(id)      ON DELETE RESTRICT,
    academic_year_id         UUID         NOT NULL REFERENCES academic_years(id) ON DELETE RESTRICT,
    total_average            DECIMAL(5,2),
    rank_in_class            INTEGER      CHECK (rank_in_class > 0),
    homeroom_teacher_comment TEXT,
    principal_comment        TEXT,
    is_published             BOOLEAN      NOT NULL DEFAULT FALSE,
    published_at             TIMESTAMP WITH TIME ZONE,
    generated_at             TIMESTAMP WITH TIME ZONE,
    created_at               TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at               TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_report_card UNIQUE (student_id, semester_id)
);

-- report_card_subjects — per-subject breakdown within a report card
CREATE TABLE report_card_subjects (
    id                   UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    report_card_id       UUID         NOT NULL REFERENCES report_cards(id) ON DELETE CASCADE,
    subject_id           UUID         NOT NULL REFERENCES subjects(id)     ON DELETE RESTRICT,
    total_marks_obtained DECIMAL(5,2) NOT NULL CHECK (total_marks_obtained >= 0),
    total_marks_possible DECIMAL(5,2) NOT NULL CHECK (total_marks_possible > 0),
    percentage           DECIMAL(5,2) NOT NULL CHECK (percentage >= 0 AND percentage <= 100),
    grade_letter         VARCHAR(5)   NOT NULL,
    teacher_comment      TEXT,
    created_at           TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_report_card_subject UNIQUE (report_card_id, subject_id)
);


-- =============================================================================
-- INDEXES
-- =============================================================================

-- Auth / Users
CREATE UNIQUE INDEX idx_users_email       ON users(email);
CREATE        INDEX idx_users_school_id   ON users(school_id) WHERE deleted_at IS NULL;

-- Students
CREATE INDEX idx_students_school_id          ON students(school_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_students_id_number_school   ON students(student_id_number, school_id);

-- Teachers
CREATE INDEX idx_teachers_school_id          ON teachers(school_id) WHERE deleted_at IS NULL;

-- Classes
CREATE INDEX idx_classes_school_year         ON classes(school_id, academic_year_id);

-- Attendance
CREATE INDEX idx_attendance_records_session  ON attendance_records(attendance_session_id);
CREATE INDEX idx_attendance_sessions_date    ON attendance_sessions(class_id, date);

-- Marks
CREATE INDEX idx_marks_exam_student          ON marks(exam_id, student_id);
CREATE INDEX idx_marks_student               ON marks(student_id);

-- Fees & Payments
CREATE INDEX idx_payments_school_date        ON payments(school_id, payment_date);
CREATE INDEX idx_student_fees_student        ON student_fees(student_id);
CREATE INDEX idx_student_fees_status         ON student_fees(school_id, status);

-- Audit
CREATE INDEX idx_audit_logs_school_created   ON audit_logs(school_id, created_at);
CREATE INDEX idx_audit_logs_entity           ON audit_logs(entity_type, entity_id);

-- Tokens
CREATE INDEX idx_refresh_tokens_token_hash   ON refresh_tokens(token_hash);
CREATE INDEX idx_refresh_tokens_user_id      ON refresh_tokens(user_id);

-- Notifications
CREATE INDEX idx_notifications_user_unread   ON notifications(user_id, is_read) WHERE is_read = FALSE;

-- Announcements
CREATE INDEX idx_announcements_school        ON announcements(school_id, is_published);

-- =============================================================================
-- UPDATED_AT AUTO-UPDATE TRIGGER
-- =============================================================================
-- A single generic trigger function that sets updated_at = NOW() on every row
-- update.  Attach to any table that has an updated_at column.

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

-- Attach trigger to all tables with updated_at
DO $$
DECLARE
    t TEXT;
BEGIN
    FOR t IN
        SELECT unnest(ARRAY[
            'schools', 'roles', 'users',
            'academic_years', 'semesters', 'grades', 'sections', 'subjects',
            'teachers', 'students', 'parents',
            'classes', 'class_students', 'class_subjects',
            'attendance_sessions', 'attendance_records',
            'exam_types', 'exams', 'marks',
            'grading_scales', 'grading_scale_ranges',
            'fee_types', 'fee_structures', 'student_fees', 'payments',
            'announcements',
            'report_cards', 'report_card_subjects'
        ])
    LOOP
        EXECUTE format(
            'CREATE TRIGGER trg_%s_updated_at
             BEFORE UPDATE ON %I
             FOR EACH ROW EXECUTE FUNCTION set_updated_at();',
            t, t
        );
    END LOOP;
END;
$$;

-- =============================================================================
-- END OF SCHEMA
-- =============================================================================
