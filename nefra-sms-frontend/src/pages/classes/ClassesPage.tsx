import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Users, BookOpen, ChevronRight } from 'lucide-react'
import { Card, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Select'
import { Modal } from '@/components/ui/Modal'
import api from '@/lib/axios'
import type { Class, Grade, Section, AcademicYear, Teacher } from '@/types'

const schema = z.object({
  academicYearId:     z.string().min(1),
  gradeId:            z.string().min(1),
  sectionId:          z.string().min(1),
  name:               z.string().min(1),
  homeroomTeacherId:  z.string().optional(),
})
type FormData = z.infer<typeof schema>

export function ClassesPage() {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const [modalOpen, setModalOpen] = useState(false)
  const [selected, setSelected] = useState<Class | null>(null)

  const { data: classes = [], isLoading } = useQuery<Class[]>({
    queryKey: ['classes'],
    queryFn: () => api.get('/classes').then((r) => r.data),
  })
  const { data: years = [] } = useQuery<AcademicYear[]>({
    queryKey: ['academic-years'],
    queryFn: () => api.get('/school/academic-years').then((r) => r.data),
  })
  const { data: grades = [] } = useQuery<Grade[]>({
    queryKey: ['grades'],
    queryFn: () => api.get('/school/grades').then((r) => r.data),
  })
  const { data: sections = [] } = useQuery<Section[]>({
    queryKey: ['sections'],
    queryFn: () => api.get('/school/sections').then((r) => r.data),
  })
  const { data: teachersData } = useQuery({
    queryKey: ['teachers-all'],
    queryFn: () => api.get('/teachers?limit=100').then((r) => r.data),
  })
  const teachers: Teacher[] = teachersData?.data ?? []

  const { data: classStudents = [] } = useQuery({
    queryKey: ['class-students', selected?.id],
    queryFn: () => api.get(`/classes/${selected!.id}/students`).then((r) => r.data),
    enabled: !!selected,
  })
  const { data: classSubjects = [] } = useQuery({
    queryKey: ['class-subjects', selected?.id],
    queryFn: () => api.get(`/classes/${selected!.id}/subjects`).then((r) => r.data),
    enabled: !!selected,
  })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const createMutation = useMutation({
    mutationFn: (body: FormData) => api.post('/classes', body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['classes'] }); setModalOpen(false); reset() },
  })

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      {/* Classes list */}
      <div className="lg:col-span-1">
        <Card>
          <CardHeader
            title={t('classes.title')}
            subtitle={`${classes.length} ${t('classes.title').toLowerCase()}`}
            action={
              <Button size="sm" onClick={() => setModalOpen(true)}>
                <Plus size={16} />
              </Button>
            }
          />
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full" />
            </div>
          ) : classes.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">{t('common.noData')}</p>
          ) : (
            <div className="space-y-1">
              {classes.map((cls) => (
                <button
                  key={cls.id}
                  onClick={() => setSelected(cls)}
                  className={`w-full flex items-center justify-between px-3 py-3 rounded-lg text-sm transition-colors ${
                    selected?.id === cls.id
                      ? 'bg-primary-50 text-primary-700 font-medium'
                      : 'hover:bg-gray-50 text-gray-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <BookOpen size={16} className="shrink-0 opacity-60" />
                    <span>{cls.name}</span>
                  </div>
                  <ChevronRight size={14} className="opacity-40" />
                </button>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Class detail */}
      <div className="lg:col-span-2 space-y-4">
        {selected ? (
          <>
            <Card>
              <CardHeader title={selected.name} subtitle={selected.academicYear?.name} />
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div><p className="text-gray-500">{t('classes.grade')}</p><p className="font-medium">{selected.grade?.name}</p></div>
                <div><p className="text-gray-500">{t('classes.section')}</p><p className="font-medium">{selected.section?.name}</p></div>
                <div>
                  <p className="text-gray-500">{t('classes.homeroomTeacher')}</p>
                  <p className="font-medium">
                    {selected.homeroomTeacher
                      ? `${selected.homeroomTeacher.user.firstName} ${selected.homeroomTeacher.user.lastName}`
                      : '—'}
                  </p>
                </div>
              </div>
            </Card>

            {/* Students */}
            <Card>
              <CardHeader title={t('classes.students')} subtitle={`${classStudents.length} ${t('nav.students').toLowerCase()}`} />
              {classStudents.length === 0 ? (
                <p className="text-sm text-gray-400">{t('classes.noStudents')}</p>
              ) : (
                <div className="space-y-2">
                  {classStudents.map((cs: any) => (
                    <div key={cs.id} className="flex items-center gap-3 py-1.5">
                      <div className="w-7 h-7 rounded-full bg-green-100 text-green-700 text-xs font-bold flex items-center justify-center shrink-0">
                        {cs.student?.firstName?.[0]}{cs.student?.lastName?.[0]}
                      </div>
                      <span className="text-sm">{cs.student?.firstName} {cs.student?.lastName}</span>
                      <span className="text-xs text-gray-400 ml-auto">{cs.student?.studentIdNumber}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Subjects */}
            <Card>
              <CardHeader title={t('classes.subjects')} subtitle={`${classSubjects.length} ${t('nav.subjects').toLowerCase()}`} />
              {classSubjects.length === 0 ? (
                <p className="text-sm text-gray-400">{t('classes.noSubjects')}</p>
              ) : (
                <div className="space-y-2">
                  {classSubjects.map((cs: any) => (
                    <div key={cs.id} className="flex items-center justify-between py-1.5 border-b border-gray-100 last:border-0">
                      <div className="flex items-center gap-2">
                        <BookOpen size={14} className="text-primary-500" />
                        <span className="text-sm font-medium">{cs.subject?.name}</span>
                      </div>
                      <span className="text-xs text-gray-500">
                        {cs.teacher?.user?.firstName} {cs.teacher?.user?.lastName}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </>
        ) : (
          <Card>
            <div className="flex flex-col items-center justify-center py-16 text-gray-400">
              <BookOpen size={40} className="mb-3 opacity-30" />
              <p className="text-sm">{t('classes.title')} — select a class to view details</p>
            </div>
          </Card>
        )}
      </div>

      {/* Create Class Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={t('classes.addClass')} size="md">
        <form onSubmit={handleSubmit((d) => createMutation.mutate(d))} className="space-y-4">
          <Select label={t('classes.academicYear')} required
            options={years.map((y) => ({ value: y.id, label: y.name }))}
            placeholder="Select year" error={errors.academicYearId?.message}
            {...register('academicYearId')} />
          <Select label={t('classes.grade')} required
            options={grades.map((g) => ({ value: g.id, label: g.name }))}
            placeholder="Select grade" error={errors.gradeId?.message}
            {...register('gradeId')} />
          <Select label={t('classes.section')} required
            options={sections.map((s) => ({ value: s.id, label: s.name }))}
            placeholder="Select section" error={errors.sectionId?.message}
            {...register('sectionId')} />
          <Select label={t('classes.homeroomTeacher')}
            options={teachers.map((t) => ({ value: t.id, label: `${t.user.firstName} ${t.user.lastName}` }))}
            placeholder="Select teacher (optional)"
            {...register('homeroomTeacherId')} />

          {/* Auto-fill name hint */}
          <input type="hidden" {...register('name')} value="Auto" />

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" type="button" onClick={() => setModalOpen(false)}>{t('common.cancel')}</Button>
            <Button type="submit" loading={createMutation.isPending}>{t('common.save')}</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
