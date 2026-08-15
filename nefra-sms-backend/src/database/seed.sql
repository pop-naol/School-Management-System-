-- =============================================================================
-- Nefra SMS — Seed Data
-- Run this AFTER schema.sql to bootstrap the system
-- =============================================================================

-- ─── Insert all roles ─────────────────────────────────────────────────────────
INSERT INTO roles (id, name, description) VALUES
  (gen_random_uuid(), 'super_admin',  'Full platform access across all schools'),
  (gen_random_uuid(), 'school_admin', 'Full access within a single school'),
  (gen_random_uuid(), 'principal',    'School principal - view & monitor access'),
  (gen_random_uuid(), 'registrar',    'Manages student enrollment and records'),
  (gen_random_uuid(), 'teacher',      'Teaches classes, takes attendance, enters marks'),
  (gen_random_uuid(), 'accountant',   'Manages fees and payments'),
  (gen_random_uuid(), 'student',      'Student portal access (Phase 3)'),
  (gen_random_uuid(), 'parent',       'Parent portal access (Phase 3)')
ON CONFLICT (name) DO NOTHING;

-- ─── Insert demo school ───────────────────────────────────────────────────────
INSERT INTO schools (id, name, email, phone, address, subscription_plan, subscription_status, is_active)
VALUES (
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'Nefra Academy',
  'admin@nefraacademy.com',
  '+251911000000',
  'Addis Ababa, Ethiopia',
  'professional',
  'active',
  true
) ON CONFLICT DO NOTHING;

-- ─── Insert super admin user ──────────────────────────────────────────────────
-- Password: Admin@1234
INSERT INTO users (
  id, school_id, role_id, first_name, last_name,
  email, password_hash, gender, is_active
)
SELECT
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  NULL,
  r.id,
  'Super',
  'Admin',
  'superadmin@nefrasms.com',
  '$2b$12$GN9PvWANtgq8XKGmNplzbOcxp7WazGRWaOXeyRqtI7DZYB.stKYLu',
  'male',
  true
FROM roles r
WHERE r.name = 'super_admin'
ON CONFLICT DO NOTHING;

-- ─── Insert school admin for demo school ──────────────────────────────────────
-- Password: Admin@1234
INSERT INTO users (
  id, school_id, role_id, first_name, last_name,
  email, password_hash, gender, is_active
)
SELECT
  'cccccccc-cccc-cccc-cccc-cccccccccccc',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  r.id,
  'School',
  'Admin',
  'admin@nefraacademy.com',
  '$2b$12$GN9PvWANtgq8XKGmNplzbOcxp7WazGRWaOXeyRqtI7DZYB.stKYLu',
  'male',
  true
FROM roles r
WHERE r.name = 'school_admin'
ON CONFLICT DO NOTHING;

-- ─── Demo academic year ───────────────────────────────────────────────────────
INSERT INTO academic_years (id, school_id, name, start_date, end_date, is_active)
VALUES (
  'dddddddd-dddd-dddd-dddd-dddddddddddd',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  '2026/2027',
  '2026-09-01',
  '2027-06-30',
  true
) ON CONFLICT DO NOTHING;

-- ─── Demo semesters ───────────────────────────────────────────────────────────
INSERT INTO semesters (id, school_id, academic_year_id, name, start_date, end_date, is_active)
VALUES
  (
    'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'dddddddd-dddd-dddd-dddd-dddddddddddd',
    'Semester 1', '2026-09-01', '2027-01-31', true
  ),
  (
    'ffffffff-ffff-ffff-ffff-ffffffffffff',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'dddddddd-dddd-dddd-dddd-dddddddddddd',
    'Semester 2', '2027-02-01', '2027-06-30', false
  )
ON CONFLICT DO NOTHING;

-- ─── Demo grades (Grade 1 to Grade 12) ───────────────────────────────────────
INSERT INTO grades (school_id, name, level)
SELECT
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'Grade ' || n,
  n
FROM generate_series(1, 12) AS n
ON CONFLICT DO NOTHING;

-- ─── Demo subjects ────────────────────────────────────────────────────────────
INSERT INTO subjects (school_id, name, code)
VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Mathematics',        'MATH'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'English',            'ENG'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Physics',            'PHY'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Chemistry',          'CHEM'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Biology',            'BIO'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'History',            'HIST'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Geography',          'GEO'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'ICT',                'ICT'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Amharic',            'AMH'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Physical Education', 'PE')
ON CONFLICT DO NOTHING;

-- =============================================================================
-- Login credentials for testing:
--   Super Admin : superadmin@nefrasms.com   / Admin@1234
--   School Admin: admin@nefraacademy.com    / Admin@1234
-- =============================================================================
