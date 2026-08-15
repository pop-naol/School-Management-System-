// ─── Enums ───────────────────────────────────────────────────────────────────

export type RoleName =
  | 'super_admin'
  | 'school_admin'
  | 'principal'
  | 'registrar'
  | 'teacher'
  | 'accountant'
  | 'student'
  | 'parent'

export type Gender = 'male' | 'female'
export type StudentStatus = 'active' | 'transferred' | 'graduated' | 'withdrawn'
export type SubscriptionPlan = 'basic' | 'professional' | 'enterprise'
export type SubscriptionStatus = 'active' | 'inactive' | 'trial' | 'suspended'

// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface Role {
  id: string
  name: RoleName
  description: string
}

export interface User {
  id: string
  schoolId: string | null
  roleId: string
  role: Role
  firstName: string
  lastName: string
  email: string
  phone: string | null
  profilePhotoUrl: string | null
  gender: Gender
  isActive: boolean
  lastLoginAt: string | null
  createdAt: string
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
}

export interface LoginResponse extends AuthTokens {
  user: User
}

// ─── School ───────────────────────────────────────────────────────────────────

export interface School {
  id: string
  name: string
  logoUrl: string | null
  address: string | null
  phone: string | null
  email: string
  website: string | null
  subscriptionPlan: SubscriptionPlan
  subscriptionStatus: SubscriptionStatus
  isActive: boolean
}

export interface AcademicYear {
  id: string
  schoolId: string
  name: string
  startDate: string
  endDate: string
  isActive: boolean
}

export interface Semester {
  id: string
  schoolId: string
  academicYearId: string
  academicYear?: AcademicYear
  name: string
  startDate: string
  endDate: string
  isActive: boolean
}

export interface Grade {
  id: string
  schoolId: string
  name: string
  level: number
}

export interface Section {
  id: string
  schoolId: string
  gradeId: string
  grade?: Grade
  name: string
  capacity: number | null
}

export interface Subject {
  id: string
  schoolId: string
  name: string
  code: string | null
  description: string | null
}

// ─── Teacher ─────────────────────────────────────────────────────────────────

export interface Teacher {
  id: string
  schoolId: string
  userId: string
  user: User
  employeeId: string | null
  qualification: string | null
  specialization: string | null
  employmentDate: string | null
  address: string | null
  createdAt: string
}

// ─── Student ─────────────────────────────────────────────────────────────────

export interface Student {
  id: string
  schoolId: string
  studentIdNumber: string
  firstName: string
  lastName: string
  gender: Gender
  dateOfBirth: string
  photoUrl: string | null
  address: string | null
  enrollmentDate: string
  status: StudentStatus
  createdAt: string
}

// ─── Class ───────────────────────────────────────────────────────────────────

export interface Class {
  id: string
  schoolId: string
  academicYearId: string
  academicYear?: AcademicYear
  gradeId: string
  grade?: Grade
  sectionId: string
  section?: Section
  name: string
  homeroomTeacherId: string | null
  homeroomTeacher?: Teacher | null
}

// ─── Pagination ───────────────────────────────────────────────────────────────

export interface PaginatedResult<T> {
  data: T[]
  meta: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

// ─── API Error ────────────────────────────────────────────────────────────────

export interface ApiError {
  statusCode: number
  message: string | string[]
  error: string
}
