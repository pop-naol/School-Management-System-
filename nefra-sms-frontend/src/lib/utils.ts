import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
}

export function getInitials(firstName: string, lastName: string): string {
  return `${firstName[0] ?? ''}${lastName[0] ?? ''}`.toUpperCase()
}

export function getRoleBadgeColor(role: string): string {
  const map: Record<string, string> = {
    super_admin:  'bg-purple-100 text-purple-800',
    school_admin: 'bg-blue-100 text-blue-800',
    principal:    'bg-indigo-100 text-indigo-800',
    registrar:    'bg-teal-100 text-teal-800',
    teacher:      'bg-green-100 text-green-800',
    accountant:   'bg-yellow-100 text-yellow-800',
    student:      'bg-gray-100 text-gray-800',
    parent:       'bg-orange-100 text-orange-800',
  }
  return map[role] ?? 'bg-gray-100 text-gray-700'
}
