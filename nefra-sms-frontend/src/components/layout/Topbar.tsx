import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLogout } from '@/hooks/useAuth'
import { useAuthStore } from '@/store/auth.store'
import { LogOut, Bell, Globe, Menu } from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface TopbarProps {
  title: string
  onMenuToggle?: () => void
}

export function Topbar({ title, onMenuToggle }: TopbarProps) {
  const { t, i18n } = useTranslation()
  const logout = useLogout()
  const user = useAuthStore((s) => s.user)
  const [langOpen, setLangOpen] = useState(false)

  const toggleLanguage = () => {
    const next = i18n.language === 'en' ? 'am' : 'en'
    i18n.changeLanguage(next)
    setLangOpen(false)
  }

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 shrink-0">
      {/* Left */}
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuToggle}
          className="lg:hidden p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
        >
          <Menu size={20} />
        </button>
        <h1 className="text-lg font-semibold text-gray-900">{title}</h1>
      </div>

      {/* Right */}
      <div className="flex items-center gap-2">
        {/* Language toggle */}
        <button
          onClick={toggleLanguage}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors"
          title="Toggle language"
        >
          <Globe size={16} />
          <span className="uppercase font-bold text-xs">
            {i18n.language === 'en' ? 'አማ' : 'EN'}
          </span>
        </button>

        {/* Notifications (placeholder) */}
        <button className="relative p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors">
          <Bell size={18} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
        </button>

        {/* Logout */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => logout.mutate()}
          loading={logout.isPending}
          className="text-gray-500"
        >
          <LogOut size={16} />
          <span className="hidden sm:inline">{t('nav.logout')}</span>
        </Button>
      </div>
    </header>
  )
}
