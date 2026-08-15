import { cn } from '@/lib/utils'

interface StatCardProps {
  title: string
  value: string | number
  icon: React.ReactNode
  color?: 'blue' | 'green' | 'purple' | 'orange'
  change?: string
}

const colors = {
  blue:   { bg: 'bg-blue-50',   icon: 'bg-blue-500',   text: 'text-blue-600' },
  green:  { bg: 'bg-green-50',  icon: 'bg-green-500',  text: 'text-green-600' },
  purple: { bg: 'bg-purple-50', icon: 'bg-purple-500', text: 'text-purple-600' },
  orange: { bg: 'bg-orange-50', icon: 'bg-orange-500', text: 'text-orange-600' },
}

export function StatCard({ title, value, icon, color = 'blue', change }: StatCardProps) {
  const c = colors[color]
  return (
    <div className={cn('rounded-xl border border-gray-200 p-5 flex items-center gap-4 bg-white shadow-sm')}>
      <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center text-white shrink-0', c.icon)}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-sm text-gray-500 truncate">{title}</p>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        {change && <p className={cn('text-xs font-medium mt-0.5', c.text)}>{change}</p>}
      </div>
    </div>
  )
}
