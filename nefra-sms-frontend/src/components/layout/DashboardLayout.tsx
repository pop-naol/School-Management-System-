import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { cn } from '@/lib/utils'

const pageTitles: Record<string, string> = {
  '/dashboard':    'nav.dashboard',
  '/teachers':     'nav.teachers',
  '/students':     'nav.students',
  '/classes':      'nav.classes',
  '/attendance':   'nav.attendance',
  '/marks':        'nav.marks',
  '/report-cards': 'nav.reports',
  '/announcements':'nav.announcements',
  '/users':        'nav.users',
  '/school':       'nav.schoolSettings',
}

export function DashboardLayout() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const titleKey = pageTitles[pathname] ?? 'nav.dashboard'

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={cn(
        'fixed inset-y-0 left-0 z-30 lg:static lg:z-auto transition-transform duration-300',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
      )}>
        <Sidebar />
      </div>

      {/* Main content */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <Topbar
          title={t(titleKey)}
          onMenuToggle={() => setSidebarOpen((v) => !v)}
        />
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
