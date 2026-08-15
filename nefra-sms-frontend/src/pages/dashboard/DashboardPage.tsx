import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import {
  Users, GraduationCap, BookOpen, Calendar,
  ClipboardList, BarChart2, FileText, DollarSign,
} from 'lucide-react'
import { StatCard } from '@/components/ui/StatCard'
import { Card, CardHeader } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import api from '@/lib/axios'
import { useAuthStore } from '@/store/auth.store'
import type { AcademicYear } from '@/types'

// ─── Role-based dashboard components ─────────────────────────────────────────

function AdminDashboard() {
  const { t } = useTranslation()
  const { data: teachers } = useQuery({ queryKey: ['teachers-count'], queryFn: () => api.get('/teachers?limit=1').then(r => r.data) })
  const { data: students } = useQuery({ queryKey: ['students-count'], queryFn: () => api.get('/students?limit=1').then(r => r.data) })
  const { data: classes }  = useQuery({ queryKey: ['classes-list'],   queryFn: () => api.get('/classes').then(r => r.data) })
  const { data: years }    = useQuery({ queryKey: ['academic-years'], queryFn: () => api.get('/school/academic-years').then(r => r.data) })
  const activeYear = (years as AcademicYear[] | undefined)?.find(y => y.isActive)

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title={t('dashboard.totalStudents')} value={students?.meta?.total ?? '—'} icon={<GraduationCap size={22}/>} color="blue" />
        <StatCard title={t('dashboard.totalTeachers')} value={teachers?.meta?.total ?? '—'} icon={<Users size={22}/>} color="green" />
        <StatCard title={t('dashboard.totalClasses')} value={Array.isArray(classes) ? classes.length : '—'} icon={<BookOpen size={22}/>} color="purple" />
        <StatCard title={t('dashboard.activeYear')} value={activeYear?.name ?? '—'} icon={<Calendar size={22}/>} color="orange" />
      </div>

      <Card>
        <CardHeader title={t('dashboard.quickActions')} />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: t('dashboard.addStudent'),    icon: <GraduationCap size={20}/>, href: '/students',     color: 'text-blue-600 bg-blue-50' },
            { label: t('dashboard.addTeacher'),    icon: <Users size={20}/>,         href: '/teachers',     color: 'text-green-600 bg-green-50' },
            { label: t('dashboard.takeAttendance'),icon: <ClipboardList size={20}/>, href: '/attendance',   color: 'text-purple-600 bg-purple-50' },
            { label: t('dashboard.enterMarks'),    icon: <BarChart2 size={20}/>,     href: '/marks',        color: 'text-orange-600 bg-orange-50' },
          ].map(a => (
            <Link key={a.label} to={a.href}
              className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-200 hover:border-gray-300 hover:shadow-sm transition-all text-center group">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${a.color}`}>{a.icon}</div>
              <span className="text-xs font-medium text-gray-700 group-hover:text-gray-900">{a.label}</span>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  )
}

function TeacherDashboard() {
  const { t } = useTranslation()
  const user = useAuthStore(s => s.user)

  // Find this teacher's profile
  const { data: teachersData } = useQuery({
    queryKey: ['my-teacher-profile'],
    queryFn: () => api.get('/teachers?limit=100').then(r => r.data),
  })
  const myProfile = teachersData?.data?.find((t: any) => t.userId === user?.id)

  const { data: mySubjects = [] } = useQuery({
    queryKey: ['teacher-classes', myProfile?.id],
    queryFn: () => api.get(`/classes/teacher/${myProfile!.id}/subjects`).then(r => r.data),
    enabled: !!myProfile?.id,
  })

  // Unique classes I teach
  const myClasses = Array.from(
    new Map((mySubjects as any[]).map((cs: any) => [cs.class?.id, cs.class])).values()
  ).filter(Boolean)

  return (
    <div className="space-y-6">
      {/* My Classes */}
      <Card>
        <CardHeader
          title={t('dashboard.myClasses')}
          subtitle={`${myClasses.length} ${t('nav.classes').toLowerCase()}`}
        />
        {myClasses.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">No classes assigned yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {myClasses.map((cls: any) => (
              <Link key={cls.id} to="/attendance"
                className="flex items-center gap-3 p-4 rounded-xl border border-gray-200 hover:border-primary-300 hover:bg-primary-50 transition-all group">
                <div className="w-10 h-10 rounded-lg bg-primary-100 text-primary-700 font-bold text-sm flex items-center justify-center shrink-0">
                  {cls.name?.slice(0, 2)}
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-sm truncate">{cls.name}</p>
                  <p className="text-xs text-gray-400 truncate">
                    {(mySubjects as any[]).filter((cs: any) => cs.class?.id === cls.id).map((cs: any) => cs.subject?.name).join(', ')}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>

      {/* Quick Actions */}
      <Card>
        <CardHeader title={t('dashboard.quickActions')} />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: t('dashboard.takeAttendance'), icon: <ClipboardList size={20}/>, href: '/attendance', color: 'text-purple-600 bg-purple-50' },
            { label: t('dashboard.enterMarks'),     icon: <BarChart2 size={20}/>,     href: '/marks',      color: 'text-orange-600 bg-orange-50' },
            { label: 'View Students',               icon: <GraduationCap size={20}/>, href: '/students',   color: 'text-blue-600 bg-blue-50' },
            { label: 'Report Cards',                icon: <FileText size={20}/>,      href: '/report-cards', color: 'text-green-600 bg-green-50' },
          ].map(a => (
            <Link key={a.label} to={a.href}
              className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-200 hover:border-gray-300 hover:shadow-sm transition-all text-center group">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${a.color}`}>{a.icon}</div>
              <span className="text-xs font-medium text-gray-700 group-hover:text-gray-900">{a.label}</span>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  )
}

function PrincipalDashboard() {
  const { t } = useTranslation()
  const { data: teachers } = useQuery({ queryKey: ['teachers-count'], queryFn: () => api.get('/teachers?limit=1').then(r => r.data) })
  const { data: students } = useQuery({ queryKey: ['students-count'], queryFn: () => api.get('/students?limit=1').then(r => r.data) })
  const { data: classes }  = useQuery({ queryKey: ['classes-list'],   queryFn: () => api.get('/classes').then(r => r.data) })

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard title={t('dashboard.totalStudents')} value={students?.meta?.total ?? '—'} icon={<GraduationCap size={22}/>} color="blue" />
        <StatCard title={t('dashboard.totalTeachers')} value={teachers?.meta?.total ?? '—'} icon={<Users size={22}/>} color="green" />
        <StatCard title={t('dashboard.totalClasses')} value={Array.isArray(classes) ? classes.length : '—'} icon={<BookOpen size={22}/>} color="purple" />
      </div>
      <Card>
        <CardHeader title={t('dashboard.quickActions')} />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: t('nav.attendance'),  icon: <ClipboardList size={20}/>, href: '/attendance',   color: 'text-purple-600 bg-purple-50' },
            { label: t('nav.marks'),       icon: <BarChart2 size={20}/>,     href: '/marks',        color: 'text-orange-600 bg-orange-50' },
            { label: t('nav.reports'),     icon: <FileText size={20}/>,      href: '/report-cards', color: 'text-green-600 bg-green-50' },
            { label: t('nav.students'),    icon: <GraduationCap size={20}/>, href: '/students',     color: 'text-blue-600 bg-blue-50' },
          ].map(a => (
            <Link key={a.label} to={a.href}
              className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-200 hover:border-gray-300 hover:shadow-sm transition-all text-center group">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${a.color}`}>{a.icon}</div>
              <span className="text-xs font-medium text-gray-700 group-hover:text-gray-900">{a.label}</span>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  )
}

function AccountantDashboard() {
  const { t } = useTranslation()
  const { data: students } = useQuery({ queryKey: ['students-count'], queryFn: () => api.get('/students?limit=1').then(r => r.data) })
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard title={t('dashboard.totalStudents')} value={students?.meta?.total ?? '—'} icon={<GraduationCap size={22}/>} color="blue" />
        <StatCard title="Total Fees" value="—" icon={<DollarSign size={22}/>} color="green" />
      </div>
      <Card>
        <CardHeader title={t('dashboard.quickActions')} />
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: t('nav.fees'),     icon: <DollarSign size={20}/>,    href: '/fees',     color: 'text-green-600 bg-green-50' },
            { label: t('nav.students'), icon: <GraduationCap size={20}/>, href: '/students', color: 'text-blue-600 bg-blue-50' },
          ].map(a => (
            <Link key={a.label} to={a.href}
              className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-200 hover:border-gray-300 hover:shadow-sm transition-all text-center group">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${a.color}`}>{a.icon}</div>
              <span className="text-xs font-medium text-gray-700 group-hover:text-gray-900">{a.label}</span>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  )
}

// ─── Main Dashboard — picks the right view by role ────────────────────────────
export function DashboardPage() {
  const { t } = useTranslation()
  const user  = useAuthStore(s => s.user)
  const role  = user?.role?.name

  return (
    <div className="space-y-6">
      {/* Welcome banner */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-xl px-6 py-5 text-white">
        <h2 className="text-xl font-bold">{t('auth.welcomeBack')}, {user?.firstName}! 👋</h2>
        <p className="text-primary-100 text-sm mt-1 capitalize">
          {role?.replace('_', ' ')} — {t('app.name')}
        </p>
      </div>

      {/* Role-based content */}
      {(role === 'super_admin' || role === 'school_admin') && <AdminDashboard />}
      {role === 'principal'  && <PrincipalDashboard />}
      {role === 'teacher'    && <TeacherDashboard />}
      {role === 'accountant' && <AccountantDashboard />}
      {role === 'registrar'  && <AdminDashboard />}
    </div>
  )
}
