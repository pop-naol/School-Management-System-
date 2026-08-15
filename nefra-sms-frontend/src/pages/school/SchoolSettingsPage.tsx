import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, CheckCircle, Trash2 } from 'lucide-react'
import { Card, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import api from '@/lib/axios'
import type { AcademicYear, Semester, Grade, Section, Subject } from '@/types'

type Tab = 'years' | 'semesters' | 'grades' | 'sections' | 'subjects' | 'examTypes'

const tabs: { key: Tab; label: string }[] = [
  { key: 'years',     label: 'school.academicYears' },
  { key: 'semesters', label: 'school.semesters' },
  { key: 'grades',    label: 'school.grades' },
  { key: 'sections',  label: 'school.sections' },
  { key: 'subjects',  label: 'school.subjects' },
  { key: 'examTypes', label: 'nav.examTypes' },
]

const yearSchema    = z.object({ name: z.string().min(1), startDate: z.string().min(1), endDate: z.string().min(1) })
const semSchema     = z.object({ name: z.string().min(1), academicYearId: z.string().min(1), startDate: z.string().min(1), endDate: z.string().min(1) })
const gradeSchema   = z.object({ name: z.string().min(1), level: z.coerce.number().min(1) })
const sectionSchema = z.object({ name: z.string().min(1), gradeId: z.string().min(1), capacity: z.coerce.number().optional() })
const subjectSchema = z.object({ name: z.string().min(1), code: z.string().optional(), description: z.string().optional() })
const examTypeSchema = z.object({
  name: z.string().min(1),
  weightPercentage: z.coerce.number().min(1).max(100),
})

export function SchoolSettingsPage() {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const [activeTab, setActiveTab] = useState<Tab>('years')
  const [modalOpen, setModalOpen] = useState(false)

  // ─── Queries ───────────────────────────────────────────────────────────────
  const { data: years = [] }     = useQuery<AcademicYear[]>({ queryKey: ['academic-years'], queryFn: () => api.get('/school/academic-years').then(r => r.data) })
  const { data: semesters = [] } = useQuery<Semester[]>({ queryKey: ['semesters'], queryFn: () => api.get('/school/semesters').then(r => r.data) })
  const { data: grades = [] }    = useQuery<Grade[]>({ queryKey: ['grades'], queryFn: () => api.get('/school/grades').then(r => r.data) })
  const { data: sections = [] }  = useQuery<Section[]>({ queryKey: ['sections'], queryFn: () => api.get('/school/sections').then(r => r.data) })
  const { data: subjects = [] }  = useQuery<Subject[]>({ queryKey: ['subjects'], queryFn: () => api.get('/school/subjects').then(r => r.data) })
  const { data: examTypes = [] } = useQuery<any[]>({ queryKey: ['exam-types'], queryFn: () => api.get('/marks/exam-types').then(r => r.data) })

  // ─── Mutations ─────────────────────────────────────────────────────────────
  const close = () => setModalOpen(false)

  const activateYear    = useMutation({ mutationFn: (id: string) => api.put(`/school/academic-years/${id}/activate`), onSuccess: () => qc.invalidateQueries({ queryKey: ['academic-years'] }) })
  const createYear      = useMutation({ mutationFn: (b: any) => api.post('/school/academic-years', b),  onSuccess: () => { qc.invalidateQueries({ queryKey: ['academic-years'] }); close() } })
  const createSem       = useMutation({ mutationFn: (b: any) => api.post('/school/semesters', b),        onSuccess: () => { qc.invalidateQueries({ queryKey: ['semesters'] }); close() } })
  const createGrade     = useMutation({ mutationFn: (b: any) => api.post('/school/grades', b),           onSuccess: () => { qc.invalidateQueries({ queryKey: ['grades'] }); close() } })
  const createSection   = useMutation({ mutationFn: (b: any) => api.post('/school/sections', b),         onSuccess: () => { qc.invalidateQueries({ queryKey: ['sections'] }); close() } })
  const createSubject   = useMutation({ mutationFn: (b: any) => api.post('/school/subjects', b),         onSuccess: () => { qc.invalidateQueries({ queryKey: ['subjects'] }); close() } })
  const createExamType  = useMutation({ mutationFn: (b: any) => api.post('/marks/exam-types', b),        onSuccess: () => { qc.invalidateQueries({ queryKey: ['exam-types'] }); close() } })
  const deleteExamType  = useMutation({ mutationFn: (id: string) => api.delete(`/marks/exam-types/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: ['exam-types'] }) })

  // ─── Forms ─────────────────────────────────────────────────────────────────
  const yearForm      = useForm({ resolver: zodResolver(yearSchema) })
  const semForm       = useForm({ resolver: zodResolver(semSchema) })
  const gradeForm     = useForm({ resolver: zodResolver(gradeSchema) })
  const sectionForm   = useForm({ resolver: zodResolver(sectionSchema) })
  const subjectForm   = useForm({ resolver: zodResolver(subjectSchema) })
  const examTypeForm  = useForm({ resolver: zodResolver(examTypeSchema) })

  const addButtonLabel: Record<Tab, string> = {
    years:     t('school.addAcademicYear'),
    semesters: t('school.addSemester'),
    grades:    t('school.addGrade'),
    sections:  t('school.addSection'),
    subjects:  t('school.addSubject'),
    examTypes: 'Add Exam Type',
  }

  // Total weight of existing exam types
  const totalWeight = examTypes.reduce((sum: number, et: any) => sum + Number(et.weightPercentage), 0)

  return (
    <div className="space-y-5">

      {/* Tab Bar */}
      <div className="flex flex-wrap gap-1 bg-white rounded-xl border border-gray-200 p-1 w-fit">
        {tabs.map((tab) => (
          <button key={tab.key} onClick={() => { setActiveTab(tab.key); setModalOpen(false) }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === tab.key ? 'bg-primary-600 text-white' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {t(tab.label)}
          </button>
        ))}
      </div>

      <Card>
        <CardHeader
          title={t(tabs.find(tb => tb.key === activeTab)?.label ?? '')}
          action={
            <Button size="sm" onClick={() => setModalOpen(true)}>
              <Plus size={16} /> {addButtonLabel[activeTab]}
            </Button>
          }
        />

        {/* ── Academic Years ─────────────────────────────────────────────── */}
        {activeTab === 'years' && (
          <div className="space-y-2">
            {years.map((y) => (
              <div key={y.id} className="flex items-center justify-between p-3 rounded-lg border border-gray-200">
                <div className="flex items-center gap-3">
                  {y.isActive && <CheckCircle size={16} className="text-green-500" />}
                  <div>
                    <p className="font-medium text-sm">{y.name}</p>
                    <p className="text-xs text-gray-400">{y.startDate} → {y.endDate}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge label={y.isActive ? t('school.active') : t('school.inactive')} color={y.isActive ? 'green' : 'gray'} />
                  {!y.isActive && (
                    <Button size="sm" variant="outline" loading={activateYear.isPending} onClick={() => activateYear.mutate(y.id)}>
                      {t('school.activateYear')}
                    </Button>
                  )}
                </div>
              </div>
            ))}
            {years.length === 0 && <p className="text-sm text-gray-400 text-center py-6">{t('common.noData')}</p>}
          </div>
        )}

        {/* ── Semesters ──────────────────────────────────────────────────── */}
        {activeTab === 'semesters' && (
          <div className="space-y-2">
            {semesters.map((s) => (
              <div key={s.id} className="flex items-center justify-between p-3 rounded-lg border border-gray-200">
                <div>
                  <p className="font-medium text-sm">{s.name}</p>
                  <p className="text-xs text-gray-400">{s.academicYear?.name} · {s.startDate} → {s.endDate}</p>
                </div>
                <Badge label={s.isActive ? t('school.active') : t('school.inactive')} color={s.isActive ? 'green' : 'gray'} />
              </div>
            ))}
            {semesters.length === 0 && <p className="text-sm text-gray-400 text-center py-6">{t('common.noData')}</p>}
          </div>
        )}

        {/* ── Grades ─────────────────────────────────────────────────────── */}
        {activeTab === 'grades' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {grades.map((g) => (
              <div key={g.id} className="p-3 rounded-lg border border-gray-200 text-center">
                <p className="font-semibold text-primary-700">{g.name}</p>
                <p className="text-xs text-gray-400">Level {g.level}</p>
              </div>
            ))}
            {grades.length === 0 && <p className="text-sm text-gray-400 col-span-4 text-center py-6">{t('common.noData')}</p>}
          </div>
        )}

        {/* ── Sections ───────────────────────────────────────────────────── */}
        {activeTab === 'sections' && (
          <div className="space-y-2">
            {sections.map((s) => (
              <div key={s.id} className="flex items-center justify-between p-3 rounded-lg border border-gray-200">
                <div>
                  <p className="font-medium text-sm">{s.grade?.name} — {s.name}</p>
                  {s.capacity && <p className="text-xs text-gray-400">Capacity: {s.capacity}</p>}
                </div>
              </div>
            ))}
            {sections.length === 0 && <p className="text-sm text-gray-400 text-center py-6">{t('common.noData')}</p>}
          </div>
        )}

        {/* ── Subjects ───────────────────────────────────────────────────── */}
        {activeTab === 'subjects' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {subjects.map((s) => (
              <div key={s.id} className="p-3 rounded-lg border border-gray-200">
                <p className="font-medium text-sm">{s.name}</p>
                {s.code && <p className="text-xs text-gray-400 mt-0.5">{s.code}</p>}
              </div>
            ))}
            {subjects.length === 0 && <p className="text-sm text-gray-400 col-span-3 text-center py-6">{t('common.noData')}</p>}
          </div>
        )}

        {/* ── Exam Types ─────────────────────────────────────────────────── */}
        {activeTab === 'examTypes' && (
          <div className="space-y-3">
            {/* Total weight indicator */}
            <div className={`flex items-center justify-between p-3 rounded-lg ${
              totalWeight === 100 ? 'bg-green-50 border border-green-200' : 'bg-yellow-50 border border-yellow-200'
            }`}>
              <p className="text-sm font-medium">
                Total Weight: <span className={totalWeight === 100 ? 'text-green-700' : 'text-yellow-700'}>{totalWeight}%</span>
              </p>
              {totalWeight !== 100 && (
                <p className="text-xs text-yellow-600">Should add up to 100%</p>
              )}
              {totalWeight === 100 && (
                <p className="text-xs text-green-600 flex items-center gap-1"><CheckCircle size={12}/> Perfect</p>
              )}
            </div>

            {/* Exam types list */}
            <div className="space-y-2">
              {examTypes.map((et: any) => (
                <div key={et.id} className="flex items-center justify-between p-3 rounded-lg border border-gray-200">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary-50 flex items-center justify-center">
                      <span className="text-sm font-bold text-primary-700">{et.weightPercentage}%</span>
                    </div>
                    <p className="font-medium text-sm">{et.name}</p>
                  </div>
                  <button
                    onClick={() => { if (confirm(`Delete "${et.name}"?`)) deleteExamType.mutate(et.id) }}
                    className="p-1.5 rounded text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              {examTypes.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-sm text-gray-400">No exam types yet.</p>
                  <p className="text-xs text-gray-400 mt-1">Example: Assignment 10%, Quiz 10%, Mid Exam 30%, Final Exam 50%</p>
                </div>
              )}
            </div>
          </div>
        )}
      </Card>

      {/* ── Modals ──────────────────────────────────────────────────────────── */}

      {activeTab === 'years' && (
        <Modal open={modalOpen} onClose={close} title={t('school.addAcademicYear')}>
          <form onSubmit={yearForm.handleSubmit(d => createYear.mutate(d))} className="space-y-4">
            <Input label="Name (e.g. 2026/2027)" required {...yearForm.register('name')} />
            <Input label="Start Date" type="date" required {...yearForm.register('startDate')} />
            <Input label="End Date" type="date" required {...yearForm.register('endDate')} />
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" type="button" onClick={close}>{t('common.cancel')}</Button>
              <Button type="submit" loading={createYear.isPending}>{t('common.save')}</Button>
            </div>
          </form>
        </Modal>
      )}

      {activeTab === 'semesters' && (
        <Modal open={modalOpen} onClose={close} title={t('school.addSemester')}>
          <form onSubmit={semForm.handleSubmit(d => createSem.mutate(d))} className="space-y-4">
            <Input label="Name (e.g. Semester 1)" required {...semForm.register('name')} />
            <select className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" required {...semForm.register('academicYearId')}>
              <option value="">Select Academic Year</option>
              {years.map(y => <option key={y.id} value={y.id}>{y.name}</option>)}
            </select>
            <Input label="Start Date" type="date" required {...semForm.register('startDate')} />
            <Input label="End Date" type="date" required {...semForm.register('endDate')} />
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" type="button" onClick={close}>{t('common.cancel')}</Button>
              <Button type="submit" loading={createSem.isPending}>{t('common.save')}</Button>
            </div>
          </form>
        </Modal>
      )}

      {activeTab === 'grades' && (
        <Modal open={modalOpen} onClose={close} title={t('school.addGrade')}>
          <form onSubmit={gradeForm.handleSubmit(d => createGrade.mutate(d))} className="space-y-4">
            <Input label="Grade Name (e.g. Grade 8)" required {...gradeForm.register('name')} />
            <Input label="Level (e.g. 8)" type="number" required {...gradeForm.register('level')} />
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" type="button" onClick={close}>{t('common.cancel')}</Button>
              <Button type="submit" loading={createGrade.isPending}>{t('common.save')}</Button>
            </div>
          </form>
        </Modal>
      )}

      {activeTab === 'sections' && (
        <Modal open={modalOpen} onClose={close} title={t('school.addSection')}>
          <form onSubmit={sectionForm.handleSubmit(d => createSection.mutate(d))} className="space-y-4">
            <Input label="Section Name (e.g. Section A)" required {...sectionForm.register('name')} />
            <select className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" required {...sectionForm.register('gradeId')}>
              <option value="">Select Grade</option>
              {grades.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
            <Input label="Capacity (optional)" type="number" {...sectionForm.register('capacity')} />
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" type="button" onClick={close}>{t('common.cancel')}</Button>
              <Button type="submit" loading={createSection.isPending}>{t('common.save')}</Button>
            </div>
          </form>
        </Modal>
      )}

      {activeTab === 'subjects' && (
        <Modal open={modalOpen} onClose={close} title={t('school.addSubject')}>
          <form onSubmit={subjectForm.handleSubmit(d => createSubject.mutate(d))} className="space-y-4">
            <Input label="Subject Name" required {...subjectForm.register('name')} />
            <Input label="Code (e.g. MATH)" {...subjectForm.register('code')} />
            <Input label="Description" {...subjectForm.register('description')} />
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" type="button" onClick={close}>{t('common.cancel')}</Button>
              <Button type="submit" loading={createSubject.isPending}>{t('common.save')}</Button>
            </div>
          </form>
        </Modal>
      )}

      {activeTab === 'examTypes' && (
        <Modal open={modalOpen} onClose={close} title="Add Exam Type">
          <form onSubmit={examTypeForm.handleSubmit(d => createExamType.mutate(d))} className="space-y-4">
            <Input label="Name (e.g. Final Exam)" required
              error={examTypeForm.formState.errors.name?.message}
              {...examTypeForm.register('name')} />
            <Input label="Weight %" type="number" min={1} max={100} required
              hint={`Remaining: ${100 - totalWeight}%`}
              error={examTypeForm.formState.errors.weightPercentage?.message}
              {...examTypeForm.register('weightPercentage')} />
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" type="button" onClick={close}>{t('common.cancel')}</Button>
              <Button type="submit" loading={createExamType.isPending}>{t('common.save')}</Button>
            </div>
          </form>
        </Modal>
      )}

    </div>
  )
}
