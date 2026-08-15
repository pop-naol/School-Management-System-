import { NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/store/auth.store'
import {
  LayoutDashboard, Users, GraduationCap, BookOpen,
  School, Settings, ChevronRight, ClipboardList,
  BarChart2, FileText, Bell,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { RoleName } from '@/types'

interface NavItem {
  key: string
  href: string
  icon: React.ReactNode
  roles: RoleName[]
}

const navItems: NavItem[] = [
  {
    key: 'nav.dashboard',
    href: '/dashboard',
    icon: <LayoutDashboard size={18} />,
    roles: ['super_admin','school_admin','principal','registrar','teacher','accountant'],
  },
  {
    key: 'nav.teachers',
    href: '/teachers',
    icon: <Users size={18} />,
    roles: ['super_admin','school_admin','principal','registrar'],
  },
  {
    key: 'nav.students',
    href: '/students',
    icon: <GraduationCap size={18} />,
    roles: ['super_admin','school_admin','principal','registrar','teacher'],
  },
  {
    key: 'nav.classes',
    href: '/classes',
    icon: <BookOpen size={18} />,
    roles: ['super_admin','school_admin','principal','registrar','teacher'],
  },
  {
    key: 'nav.attendance',
    href: '/attendance',
    icon: <ClipboardList size={18} />,
    roles: ['super_admin','school_admin','principal','teacher'],
  },
  {
    key: 'nav.marks',
    href: '/marks',
    icon: <BarChart2 size={18} />,
    roles: ['super_admin','school_admin','principal','teacher'],
  },
  {
    key: 'nav.reports',
    href: '/report-cards',
    icon: <FileText size={18} />,
    roles: ['super_admin','school_admin','principal','teacher'],
  },
  {
    key: 'nav.announcements',
    href: '/announcements',
    icon: <Bell size={18} />,
    roles: ['super_admin','school_admin','principal','teacher'],
  },
  {
    key: 'nav.users',
    href: '/users',
    icon: <Users size={18} />,
    roles: ['super_admin','school_admin'],
  },
  {
    key: 'nav.schoolSettings',
    href: '/school',
    icon: <Settings size={18} />,
    roles: ['super_admin','school_admin'],
  },
]

export function Sidebar() {
  const { t } = useTranslation()
  const user = useAuthStore((s) => s.user)
  const role = user?.role?.name as RoleName

  const visible = navItems.filter((item) => item.roles.includes(role))

  return (
    <aside className="flex flex-col h-full w-64 bg-sidebar text-white shrink-0">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-white/10">
        <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center">
          <School size={18} className="text-white" />
        </div>
        <div>
          <p className="font-bold text-sm leading-tight">{t('app.name')}</p>
          <p className="text-white/50 text-xs">{t('app.tagline')}</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto scrollbar-thin">
        {visible.map((item) => (
          <NavLink
            key={item.href}
            to={item.href}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors group',
                isActive
                  ? 'bg-primary-600 text-white'
                  : 'text-white/70 hover:bg-white/10 hover:text-white',
              )
            }
          >
            {item.icon}
            <span className="flex-1">{t(item.key)}</span>
            <ChevronRight size={14} className="opacity-0 group-hover:opacity-50 transition-opacity" />
          </NavLink>
        ))}
      </nav>

      {/* User info at bottom */}
      <div className="px-4 py-4 border-t border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary-500 flex items-center justify-center text-xs font-bold">
            {user?.firstName?.[0]}{user?.lastName?.[0]}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{user?.firstName} {user?.lastName}</p>
            <p className="text-xs text-white/50 capitalize">{user?.role?.name?.replace('_', ' ')}</p>
          </div>
        </div>
      </div>
    </aside>
  )
}
