import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useForm, useFieldArray } from 'react-hook-form'
import { Plus, Save, BookOpen } from 'lucide-react'
import { Card, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import api from '@/lib/axios'
import type { Class, Semester, Subject } from '@/types'

export function MarksPage() {
  const { t } = useTranslation()
  const qc = useQueryClient()

  const [classId, setClassId]     = useState('')
  const [semesterId, setSemesterId] = useState('')
  const [selectedExam, setSelectedExam] = useState<any>(null)
  const [examModalOpen, setExamModalOpen] = useState(false)
  const [marksData, setMarksData]   = useState<Record<string, string>>({})
  const [saved, setSaved] = useState(false)

  const { data: classes = [] }    = useQuery<Class[]>({ queryKey: ['classes'], queryFn: () => api.get('/classes').then(r => r.data) })
  const { data: semesters = [] }  = useQuery<Semester[]>({ queryKey: ['semesters'], queryFn: () => api.get('/school/semesters').then(r => r.data) })
  const { data: examTypes = [] }  = useQuery({ queryKey: ['exam-types'], queryFn: () => api.get('/marks/exam-types').then(r => r.data) })
  const { data: classSubjects = [] } = useQuery({ queryKey: ['class-subjects', classId], queryFn: () => api.get(`/classes/${classId}/subjects`).then(r => r.data), enabled: !!classId })
  const { data: classStudents = [] } = useQuery({ queryKey: ['class-students', classId], queryFn: () => api.get(`/classes/${classId}/students`).then(r => r.data), enabled: !!classId })
  const { data: exams = [] } = useQuery({
    queryKey: ['exams', classId, semesterId],
    queryFn: () => api.get(`/marks/exams?classId=${classId}&semesterId=${semesterId}`).then(r => r.data),
    enabled: !!classId && !!semesterId,
  })
  const { data: examMarks = [] } = useQuery({
    queryKey: ['exam-marks', selectedExam?.id],
    queryFn: () => api.get(`/marks/exams/${selectedExam.id}/marks`).then(r => r.data),
    enabled: !!selectedExam,
    onSuccess: (data: any[]) => {
      const m: Record<string, string> = {}
      data.forEach((mark: any) => { m[mark.studentId] = String(mark.marksObtained) })
      setMarksData(m)
    },
  })

  // Exam form
  const examForm = useForm({ defaultValues: { classId: '', subjectId: '', examTypeId: '', semesterId: '', name: '', totalMarks: 100, examDate: '' } })

  const createExamMutation = useMutation({
    mutationFn: (body: any) => api.post('/marks/exams', body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['exams'] }); setExamModalOpen(false); examForm.reset() },
  })

  const saveMarksMutation = useMutation({
    mutationFn: () => api.post(`/marks/exams/${selectedExam.id}/marks`, {
      marks: classStudents
        .filter((cs: any) => marksData[cs.studentId] !== undefined && marksData[cs.studentId] !== '')
        .map((cs: any) => ({
          studentId: cs.studentId,
          marksObtained: parseFloat(marksData[cs.studentId]),
        })),
    }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['exam-marks'] }); setSaved(true); setTimeout(() => setSaved(false), 3000) },
  })

  const handleSelectExam = (exam: any) => {
    setSelectedExam(exam)
    setMarksData({})
    setSaved(false)
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      {/* Left — exam list */}
      <div className="lg:col-span-1 space-y-4">
        <Card>
          <CardHeader title="Exams" action={
            <Button size="sm" onClick={() => setExamModalOpen(true)}><Plus size={14}/></Button>
          } />
          <div className="grid grid-cols-2 gap-3 mb-4">
            <Select options={classes.map(c => ({ value: c.id, label: c.name }))} placeholder="Class"
              value={classId} onChange={e => { setClassId(e.target.value); setSelectedExam(null) }} />
            <Select options={semesters.map(s => ({ value: s.id, label: s.name }))} placeholder="Semester"
              value={semesterId} onChange={e => setSemesterId(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            {exams.length === 0 && <p className="text-sm text-gray-400 text-center py-4">No exams yet</p>}
            {exams.map((exam: any) => (
              <button key={exam.id} onClick={() => handleSelectExam(exam)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors ${
                  selectedExam?.id === exam.id ? 'bg-primary-50 text-primary-700 font-medium' : 'hover:bg-gray-50'
                }`}>
                <p className="font-medium truncate">{exam.name}</p>
                <p className="text-xs text-gray-400">{exam.subject?.name} · {exam.examType?.name} ({exam.examType?.weightPercentage}%)</p>
              </button>
            ))}
          </div>
        </Card>
      </div>

      {/* Right — marks entry */}
      <div className="lg:col-span-2">
        {selectedExam ? (
          <Card>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-semibold text-gray-900">{selectedExam.name}</h3>
                <p className="text-sm text-gray-500">Total marks: {selectedExam.totalMarks} · {selectedExam.examType?.name} ({selectedExam.examType?.weightPercentage}%)</p>
              </div>
              <Button size="sm" loading={saveMarksMutation.isPending} onClick={() => saveMarksMutation.mutate()}>
                <Save size={14}/> {saved ? '✓ Saved!' : 'Save Marks'}
              </Button>
            </div>

            <div className="space-y-2">
              {classStudents.length === 0 && <p className="text-sm text-gray-400 text-center py-6">No students in this class</p>}
              {classStudents.map((cs: any) => {
                const student = cs.student
                const val = marksData[cs.studentId] ?? ''
                const num = parseFloat(val)
                const pct = !isNaN(num) ? (num / Number(selectedExam.totalMarks)) * 100 : null
                const grade = pct !== null
                  ? pct >= 90 ? 'A+' : pct >= 80 ? 'A' : pct >= 70 ? 'B' : pct >= 60 ? 'C' : pct >= 50 ? 'D' : 'F'
                  : ''
                const gradeColor = grade === 'F' ? 'red' : pct && pct >= 70 ? 'green' : 'yellow'

                return (
                  <div key={cs.studentId} className="flex items-center gap-4 py-2 border-b border-gray-100 last:border-0">
                    <div className="w-8 h-8 rounded-full bg-green-100 text-green-700 text-xs font-bold flex items-center justify-center shrink-0">
                      {student?.firstName?.[0]}{student?.lastName?.[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{student?.firstName} {student?.lastName}</p>
                      <p className="text-xs text-gray-400">{student?.studentIdNumber}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        max={selectedExam.totalMarks}
                        step={0.5}
                        value={val}
                        onChange={e => { setMarksData(prev => ({ ...prev, [cs.studentId]: e.target.value })); setSaved(false) }}
                        placeholder={`/ ${selectedExam.totalMarks}`}
                        className="w-24 rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-right focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                      {grade && <Badge label={grade} color={gradeColor as any} />}
                      {pct !== null && (
                        <span className="text-xs text-gray-400 w-12 text-right">{pct.toFixed(1)}%</span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </Card>
        ) : (
          <Card>
            <div className="flex flex-col items-center justify-center py-16 text-gray-400">
              <BookOpen size={40} className="mb-3 opacity-30" />
              <p className="text-sm">Select an exam to enter marks</p>
            </div>
          </Card>
        )}
      </div>

      {/* Create Exam Modal */}
      <Modal open={examModalOpen} onClose={() => setExamModalOpen(false)} title="Create Exam" size="md">
        <form onSubmit={examForm.handleSubmit(d => createExamMutation.mutate({ ...d, classId, semesterId }))} className="space-y-4">
          <Input label="Exam Name" required {...examForm.register('name')} />
          <div className="grid grid-cols-2 gap-4">
            <Select label="Subject" required
              options={classSubjects.map((cs: any) => ({ value: cs.subjectId, label: cs.subject?.name }))}
              placeholder="Select subject"
              {...examForm.register('subjectId')} />
            <Select label="Exam Type" required
              options={examTypes.map((et: any) => ({ value: et.id, label: `${et.name} (${et.weightPercentage}%)` }))}
              placeholder="Select type"
              {...examForm.register('examTypeId')} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Total Marks" type="number" required {...examForm.register('totalMarks')} />
            <Input label="Exam Date" type="date" {...examForm.register('examDate')} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" type="button" onClick={() => setExamModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={createExamMutation.isPending}>Create</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
