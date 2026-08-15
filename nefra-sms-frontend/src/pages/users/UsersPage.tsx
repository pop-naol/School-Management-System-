import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, UserCheck, UserX } from 'lucide-react'
import { Card, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Table } from '@/components/ui/Table'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import { Pagination } from '@/components/ui/Pagination'
import { getRoleBadgeColor, formatDate } from '@/lib/utils'
import api from '@/lib/axios'
import type { User, RoleName } from '@/types'

const schema = z.object({
  firstName: z.string().min(1),
  lastName:  z.string().min(1),
  email:     z.string().email(),
  password:  z.string().min(8),
  gender:    z.enum(['male', 'female']),
  roleName:  z.string().min(1),
  phone:     z.string().optional(),
})
type FormData = z.infer<typeof schema>

const roleOptions: { value: RoleName; label: string }[] = [
  { value: 'school_admin', label: 'School Admin' },
  { value: 'principal',    label: 'Principal' },
  { value: 'registrar',    label: 'Registrar' },
  { value: 'teacher',      label: 'Teacher' },
  { value: 'accountant',   label: 'Accountant' },
]

export function UsersPage() {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const [page, setPage] = useState(1)
  const [modalOpen, setModalOpen] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['users', page],
    queryFn: () => api.get(`/users?page=${page}&limit=10`).then((r) => r.data),
  })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const createMutation = useMutation({
    mutationFn: (body: FormData) => api.post('/users', body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); setModalOpen(false); reset() },
  })

  const activateMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/users/${id}/activate`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  })

  const deactivateMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/users/${id}/deactivate`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  })

  const users: User[] = data?.data ?? []

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title={t('users.title')}
          subtitle={`${data?.meta?.total ?? 0} ${t('users.title').toLowerCase()}`}
          action={
            <Button size="sm" onClick={() => setModalOpen(true)}>
              <Plus size={16} /> {t('users.addUser')}
            </Button>
          }
        />

        <Table
          loading={isLoading}
          keyExtractor={(u) => u.id}
          data={users}
          emptyMessage={t('common.noData')}
          columns={[
            {
              key: 'name', header: t('common.name'),
              render: (u) => (
                <div>
                  <p className="font-medium">{u.firstName} {u.lastName}</p>
                  <p className="text-xs text-gray-400">{u.email}</p>
                </div>
              ),
            },
            {
              key: 'role', header: t('users.role'),
              render: (u) => (
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${getRoleBadgeColor(u.role?.name)}`}>
                  {t(`users.roles.${u.role?.name}` as any)}
                </span>
              ),
            },
            {
              key: 'status', header: t('common.status'),
              render: (u) => (
                <Badge label={u.isActive ? t('common.active') : t('common.inactive')}
                  color={u.isActive ? 'green' : 'gray'} />
              ),
            },
            { key: 'createdAt', header: t('common.createdAt'), render: (u) => formatDate(u.createdAt) },
            {
              key: 'actions', header: t('common.actions'), className: 'w-28',
              render: (u) => (
                <div className="flex gap-1">
                  {u.isActive ? (
                    <button onClick={() => deactivateMutation.mutate(u.id)}
                      className="flex items-center gap-1 px-2 py-1 rounded text-xs text-red-600 hover:bg-red-50 transition-colors">
                      <UserX size={13} /> {t('users.deactivate')}
                    </button>
                  ) : (
                    <button onClick={() => activateMutation.mutate(u.id)}
                      className="flex items-center gap-1 px-2 py-1 rounded text-xs text-green-600 hover:bg-green-50 transition-colors">
                      <UserCheck size={13} /> {t('users.activate')}
                    </button>
                  )}
                </div>
              ),
            },
          ]}
        />

        <Pagination
          page={page} totalPages={data?.meta?.totalPages ?? 1}
          total={data?.meta?.total ?? 0} limit={10} onChange={setPage}
        />
      </Card>

      <Modal open={modalOpen} onClose={() => { setModalOpen(false); reset() }} title={t('users.addUser')} size="md">
        <form onSubmit={handleSubmit((d) => createMutation.mutate(d))} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label={t('common.name')} required error={errors.firstName?.message} {...register('firstName')} />
            <Input label="Last Name" required error={errors.lastName?.message} {...register('lastName')} />
          </div>
          <Input label={t('common.email')} type="email" required error={errors.email?.message} {...register('email')} />
          <Input label={t('auth.password')} type="password" required error={errors.password?.message} {...register('password')} />
          <div className="grid grid-cols-2 gap-4">
            <Select label={t('common.gender')} required
              options={[{ value: 'male', label: t('common.male') }, { value: 'female', label: t('common.female') }]}
              error={errors.gender?.message} {...register('gender')} />
            <Select label={t('users.role')} required
              options={roleOptions} placeholder="Select role"
              error={errors.roleName?.message} {...register('roleName')} />
          </div>
          <Input label={t('common.phone')} {...register('phone')} />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" type="button" onClick={() => { setModalOpen(false); reset() }}>{t('common.cancel')}</Button>
            <Button type="submit" loading={createMutation.isPending}>{t('common.save')}</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
