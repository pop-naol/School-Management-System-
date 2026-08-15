import { cn } from '@/lib/utils'

type Color = 'blue' | 'green' | 'red' | 'yellow' | 'purple' | 'gray' | 'teal' | 'orange'

interface BadgeProps {
  label: string
  color?: Color
  className?: string
}

const colors: Record<Color, string> = {
  blue:   'bg-blue-100 text-blue-800',
  green:  'bg-green-100 text-green-800',
  red:    'bg-red-100 text-red-800',
  yellow: 'bg-yellow-100 text-yellow-800',
  purple: 'bg-purple-100 text-purple-800',
  gray:   'bg-gray-100 text-gray-700',
  teal:   'bg-teal-100 text-teal-800',
  orange: 'bg-orange-100 text-orange-800',
}

export function Badge({ label, color = 'gray', className }: BadgeProps) {
  return (
    <span className={cn('inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium', colors[color], className)}>
      {label}
    </span>
  )
}
