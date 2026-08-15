import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Pencil, Trash2, Search } from 'lucide-react'
import { Card, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Table } from '@/components/ui/Table'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import { Pagination } from '@/components/ui/Pagination'
import { getInitials, formatDate } from '@/lib/utils'
import api from '@/lib/axios'
import type { Teacher } from '@/types'

const schema = z.object({
  firstName:      z.string().min(1),
  lastName:       z.string().min(1),
  email:          z.string().email(),
  password:       z.string().min(8).optional().or(z.literal('')),
  gender:         z.enum(['male', 'female']),
  phone:          z.string().optional(),
  employeeId:     z.string().optional(),
  qualification:  z.string().optional(),
  specialization: z.string().optional(),
  employmentDate: z.string().optional(),
})
type FormData = z.infer<typeof schema>

export function TeachersPage() {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Teacher | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['teachers', page],
    queryFn: () => api.get(`/teachers?page=${page}&limit=10`).then((r) => r.data),
  })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const createMutation = useMutation({
    mutationFn: (body: FormData) => api.post('/teachers', body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['teachers'] }); closeModal() },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<FormData> }) =>
      api.put(`/teachers/${id}`, body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['teachers'] }); closeModal() },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/teachers/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['teachers'] }),
  })

  const openCreate = () => { setEditing(null); reset({}); setModalOpen(true) }
  const openEdit = (t: Teacher) => {
    setEditing(t)
    reset({
      firstName: t.user.firstName, lastName: t.user.lastName,
      email: t.user.email, gender: t.user.gender,
      phone: t.user.phone ?? '', employeeId: t.employeeId ?? '',
      qualification: t.qualification ?? '', specialization: t.specialization ?? '',
      employmentDate: t.employmentDate ?? '',
    })
    setModalOpen(true)
  }
  const closeModal = () => { setModalOpen(false); setEditing(null); reset({}) }

  const onSubmit = (data: FormData) => {
    if (editing) updateMutation.mutate({ id: editing.id, body: data })
    else createMutation.mutate(data)
  }

  const teachers: Teacher[] = data?.data ?? []
  const filtered = search
    ? teachers.filter((t) =>
        `${t.user.firstName} ${t.user.lastName}`.toLowerCase().includes(search.toLowerCase()))
    : teachers

  const isPending = createMutation.isPending || updateMutation.isPending

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title={t('teachers.title')}
          subtitle={`${data?.meta?.total ?? 0} ${t('teachers.title').toLowerCase()}`}
          action={
            <Button size="sm" onClick={openCreate}>
              <Plus size={16} /> {t('teachers.addTeacher')}
            </Button>
          }
        />

        {/* Search */}
        <div className="mb-4 max-w-xs">
          <Input
            placeholder={t('common.search') + '...'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <Table
          loading={isLoading}
          keyExtractor={(t) => t.id}
          data={filtered}
          emptyMessage={t('common.noData')}
          columns={[
            {
              key: 'name', header: t('common.name'),
              render: (t) => (
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-xs font-bold shrink-0">
                    {getInitials(t.user.firstName, t.user.lastName)}
                  </div>
                  <div>
                    <p className="font-medium">{t.user.firstName} {t.user.lastName}</p>
                    <p className="text-xs text-gray-400">{t.user.email}</p>
                  </div>
                </div>
              ),
            },
            { key: 'employeeId', header: t('teachers.employeeId'), render: (t) => t.employeeId ?? '—' },
            { key: 'specialization', header: t('teachers.specialization'), render: (t) => t.specialization ?? '—' },
            {
              key: 'gender', header: t('common.gender'),
              render: (t) => (
                <Badge label={t.user.gender === 'male' ? t('common.male') : t('common.female')}
                  color={t.user.gender === 'male' ? 'blue' : 'purple'} />
              ),
            },
            {
              key: 'actions', header: t('common.actions'), className: 'w-24',
              render: (teacher) => (
                <div className="flex gap-1">
                  <button onClick={() => openEdit(teacher)}
                    className="p-1.5 rounded text-gray-400 hover:text-primary-600 hover:bg-primary-50">
                    <Pencil size={14} />
                  </button>
                  <button onClick={() => { if (confirm(t('teachers.deleteConfirm'))) deleteMutation.mutate(teacher.id) }}
                    className="p-1.5 rounded text-gray-400 hover:text-red-600 hover:bg-red-50">
                    <Trash2 size={14} />
                  </button>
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

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen} onClose={closeModal} size="lg"
        title={editing ? t('teachers.editTeacher') : t('teachers.addTeacher')}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label={t('teachers.firstName')} required error={errors.firstName?.message} {...register('firstName')} />
            <Input label={t('teachers.lastName')} required error={errors.lastName?.message} {...register('lastName')} />
          </div>
          <Input label={t('common.email')} type="email" required={!editing} error={errors.email?.message} {...register('email')} />
          {!editing && (
            <Input label={t('auth.password')} type="password" required error={errors.password?.message} {...register('password')} />
          )}
          <div className="grid grid-cols-2 gap-4">
            <Select label={t('common.gender')} required
              options={[{ value: 'male', label: t('common.male') }, { value: 'female', label: t('common.female') }]}
              error={errors.gender?.message} {...register('gender')} />
            <Input label={t('common.phone')} {...register('phone')} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label={t('teachers.employeeId')} {...register('employeeId')} />
            <Input label={t('teachers.qualification')} {...register('qualification')} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label={t('teachers.specialization')} {...register('specialization')} />
            <Input label={t('teachers.employmentDate')} type="date" {...register('employmentDate')} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" type="button" onClick={closeModal}>{t('common.cancel')}</Button>
            <Button type="submit" loading={isPending}>{t('common.save')}</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
