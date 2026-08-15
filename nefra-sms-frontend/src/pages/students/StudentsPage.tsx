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
import { formatDate, getInitials } from '@/lib/utils'
import api from '@/lib/axios'
import type { Student } from '@/types'

const schema = z.object({
  firstName:       z.string().min(1),
  lastName:        z.string().min(1),
  gender:          z.enum(['male', 'female']),
  dateOfBirth:     z.string().min(1),
  studentIdNumber: z.string().optional(),
  address:         z.string().optional(),
  enrollmentDate:  z.string().optional(),
})
type FormData = z.infer<typeof schema>

const statusColors: Record<string, 'green' | 'blue' | 'gray' | 'red'> = {
  active: 'green', transferred: 'blue', graduated: 'gray', withdrawn: 'red',
}

export function StudentsPage() {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Student | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['students', page, search],
    queryFn: () => api.get(`/students?page=${page}&limit=10${search ? `&search=${search}` : ''}`).then((r) => r.data),
  })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const createMutation = useMutation({
    mutationFn: (body: FormData) => api.post('/students', body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['students'] }); closeModal() },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<FormData> }) =>
      api.put(`/students/${id}`, body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['students'] }); closeModal() },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/students/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['students'] }),
  })

  const openCreate = () => { setEditing(null); reset({}); setModalOpen(true) }
  const openEdit = (s: Student) => {
    setEditing(s)
    reset({ firstName: s.firstName, lastName: s.lastName, gender: s.gender,
      dateOfBirth: s.dateOfBirth, address: s.address ?? '', enrollmentDate: s.enrollmentDate })
    setModalOpen(true)
  }
  const closeModal = () => { setModalOpen(false); setEditing(null); reset({}) }

  const onSubmit = (data: FormData) => {
    if (editing) updateMutation.mutate({ id: editing.id, body: data })
    else createMutation.mutate(data)
  }

  const students: Student[] = data?.data ?? []
  const isPending = createMutation.isPending || updateMutation.isPending

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title={t('students.title')}
          subtitle={`${data?.meta?.total ?? 0} ${t('students.title').toLowerCase()}`}
          action={
            <Button size="sm" onClick={openCreate}>
              <Plus size={16} /> {t('students.addStudent')}
            </Button>
          }
        />

        {/* Search */}
        <div className="mb-4 max-w-xs">
          <Input
            placeholder={t('common.search') + '...'}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          />
        </div>

        <Table
          loading={isLoading}
          keyExtractor={(s) => s.id}
          data={students}
          emptyMessage={t('common.noData')}
          columns={[
            {
              key: 'name', header: t('common.name'),
              render: (s) => (
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-green-100 text-green-700 flex items-center justify-center text-xs font-bold shrink-0">
                    {getInitials(s.firstName, s.lastName)}
                  </div>
                  <div>
                    <p className="font-medium">{s.firstName} {s.lastName}</p>
                    <p className="text-xs text-gray-400">{s.studentIdNumber}</p>
                  </div>
                </div>
              ),
            },
            {
              key: 'gender', header: t('common.gender'),
              render: (s) => (
                <Badge label={s.gender === 'male' ? t('common.male') : t('common.female')}
                  color={s.gender === 'male' ? 'blue' : 'purple'} />
              ),
            },
            { key: 'dateOfBirth', header: t('students.dateOfBirth'), render: (s) => formatDate(s.dateOfBirth) },
            { key: 'enrollmentDate', header: t('students.enrollmentDate'), render: (s) => formatDate(s.enrollmentDate) },
            {
              key: 'status', header: t('common.status'),
              render: (s) => (
                <Badge label={t(`students.status.${s.status}`)} color={statusColors[s.status]} />
              ),
            },
            {
              key: 'actions', header: t('common.actions'), className: 'w-24',
              render: (student) => (
                <div className="flex gap-1">
                  <button onClick={() => openEdit(student)}
                    className="p-1.5 rounded text-gray-400 hover:text-primary-600 hover:bg-primary-50">
                    <Pencil size={14} />
                  </button>
                  <button onClick={() => { if (confirm(t('students.deleteConfirm'))) deleteMutation.mutate(student.id) }}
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
        title={editing ? t('students.editStudent') : t('students.addStudent')}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label={t('students.firstName')} required error={errors.firstName?.message} {...register('firstName')} />
            <Input label={t('students.lastName')} required error={errors.lastName?.message} {...register('lastName')} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select label={t('common.gender')} required
              options={[{ value: 'male', label: t('common.male') }, { value: 'female', label: t('common.female') }]}
              error={errors.gender?.message} {...register('gender')} />
            <Input label={t('students.dateOfBirth')} type="date" required error={errors.dateOfBirth?.message} {...register('dateOfBirth')} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label={t('students.studentId')} {...register('studentIdNumber')} />
            <Input label={t('students.enrollmentDate')} type="date" {...register('enrollmentDate')} />
          </div>
          <Input label={t('common.address')} {...register('address')} />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" type="button" onClick={closeModal}>{t('common.cancel')}</Button>
            <Button type="submit" loading={isPending}>{t('common.save')}</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
