import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from '@/store/auth.store'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { LoginPage } from '@/pages/auth/LoginPage'
import { DashboardPage } from '@/pages/dashboard/DashboardPage'
import { TeachersPage } from '@/pages/teachers/TeachersPage'
import { StudentsPage } from '@/pages/students/StudentsPage'
import { ClassesPage } from '@/pages/classes/ClassesPage'
import { UsersPage } from '@/pages/users/UsersPage'
import { SchoolSettingsPage } from '@/pages/school/SchoolSettingsPage'
import { AttendancePage } from '@/pages/attendance/AttendancePage'
import { MarksPage } from '@/pages/marks/MarksPage'
import { ReportCardsPage } from '@/pages/report-cards/ReportCardsPage'
import { AnnouncementsPage } from '@/pages/announcements/AnnouncementsPage'

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <>{children}</>
}

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />

      {/* Protected — all inside DashboardLayout */}
      <Route path="/" element={<PrivateRoute><DashboardLayout /></PrivateRoute>}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard"     element={<DashboardPage />} />
        <Route path="teachers"      element={<TeachersPage />} />
        <Route path="students"      element={<StudentsPage />} />
        <Route path="classes"       element={<ClassesPage />} />
        <Route path="attendance"    element={<AttendancePage />} />
        <Route path="marks"         element={<MarksPage />} />
        <Route path="report-cards"  element={<ReportCardsPage />} />
        <Route path="announcements" element={<AnnouncementsPage />} />
        <Route path="users"         element={<UsersPage />} />
        <Route path="school"        element={<SchoolSettingsPage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
