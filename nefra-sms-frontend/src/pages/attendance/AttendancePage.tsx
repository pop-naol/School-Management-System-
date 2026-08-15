import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { CheckCircle, XCircle, Clock, AlertCircle, Save } from 'lucide-react'
import { Card, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Select'
import { Badge } from '@/components/ui/Badge'
import api from '@/lib/axios'
import type { Class, Semester, Subject } from '@/types'

type AttStatus = 'present' | 'absent' | 'late' | 'excused'

const statusConfig: Record<AttStatus, { label: string; color: string; icon: React.ReactNode }> = {
  present: { label: 'Present', color: 'bg-green-100 text-green-700 border-green-300',  icon: <CheckCircle size={14}/> },
  absent:  { label: 'Absent',  color: 'bg-red-100 text-red-700 border-red-300',        icon: <XCircle size={14}/> },
  late:    { label: 'Late',    color: 'bg-yellow-100 text-yellow-700 border-yellow-300', icon: <Clock size={14}/> },
  excused: { label: 'Excused', color: 'bg-blue-100 text-blue-700 border-blue-300',     icon: <AlertCircle size={14}/> },
}

export function AttendancePage() {
  const { t } = useTranslation()
  const qc = useQueryClient()

  const [classId, setClassId]     = useState('')
  const [semesterId, setSemesterId] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [date, setDate]           = useState(new Date().toISOString().split('T')[0])
  const [attendance, setAttendance] = useState<Record<string, AttStatus>>({})
  const [saved, setSaved]         = useState(false)

  const { data: classes = [] } = useQuery<Class[]>({
    queryKey: ['classes'],
    queryFn: () => api.get('/classes').then(r => r.data),
  })
  const { data: semesters = [] } = useQuery<Semester[]>({
    queryKey: ['semesters'],
    queryFn: () => api.get('/school/semesters').then(r => r.data),
  })
  const { data: classSubjects = [] } = useQuery({
    queryKey: ['class-subjects', classId],
    queryFn: () => api.get(`/classes/${classId}/subjects`).then(r => r.data),
    enabled: !!classId,
  })
  const { data: classStudents = [] } = useQuery({
    queryKey: ['class-students', classId],
    queryFn: () => api.get(`/classes/${classId}/students`).then(r => r.data),
    enabled: !!classId,
  })

  const saveMutation = useMutation({
    mutationFn: () => api.post('/attendance', {
      classId, semesterId,
      subjectId: subjectId || undefined,
      date,
      records: Object.entries(attendance).map(([studentId, status]) => ({ studentId, status })),
    }),
    onSuccess: () => { setSaved(true); setTimeout(() => setSaved(false), 3000) },
  })

  // Pre-fill all students as present when class loads
  const handleClassChange = (id: string) => {
    setClassId(id)
    setAttendance({})
    setSaved(false)
  }

  const loadStudentsPresent = () => {
    const map: Record<string, AttStatus> = {}
    classStudents.forEach((cs: any) => { map[cs.studentId] = 'present' })
    setAttendance(map)
  }

  const setStatus = (studentId: string, status: AttStatus) => {
    setAttendance(prev => ({ ...prev, [studentId]: status }))
    setSaved(false)
  }

  const readyToSave = classId && semesterId && date && Object.keys(attendance).length > 0

  const summary = {
    present: Object.values(attendance).filter(s => s === 'present').length,
    absent:  Object.values(attendance).filter(s => s === 'absent').length,
    late:    Object.values(attendance).filter(s => s === 'late').length,
    excused: Object.values(attendance).filter(s => s === 'excused').length,
  }

  return (
    <div className="space-y-5">
      {/* Setup */}
      <Card>
        <CardHeader title={t('nav.attendance')} />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Select
            label="Class" required
            options={classes.map(c => ({ value: c.id, label: c.name }))}
            placeholder="Select class"
            value={classId}
            onChange={e => handleClassChange(e.target.value)}
          />
          <Select
            label="Semester" required
            options={semesters.map(s => ({ value: s.id, label: s.name }))}
            placeholder="Select semester"
            value={semesterId}
            onChange={e => setSemesterId(e.target.value)}
          />
          <Select
            label="Subject (optional)"
            options={classSubjects.map((cs: any) => ({ value: cs.subjectId, label: cs.subject?.name }))}
            placeholder="General / Homeroom"
            value={subjectId}
            onChange={e => setSubjectId(e.target.value)}
          />
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-gray-700">Date <span className="text-red-500">*</span></label>
            <input type="date" value={date} onChange={e => setDate(e.target.value)}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
          </div>
        </div>
        {classId && classStudents.length > 0 && Object.keys(attendance).length === 0 && (
          <div className="mt-4">
            <Button size="sm" variant="outline" onClick={loadStudentsPresent}>
              Mark all Present to start
            </Button>
          </div>
        )}
      </Card>

      {/* Attendance sheet */}
      {classId && classStudents.length > 0 && Object.keys(attendance).length > 0 && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div className="flex gap-3">
              {(Object.entries(summary) as [AttStatus, number][]).map(([s, count]) => (
                <div key={s} className="flex items-center gap-1.5 text-sm">
                  {statusConfig[s].icon}
                  <span className="font-semibold">{count}</span>
                  <span className="text-gray-500">{statusConfig[s].label}</span>
                </div>
              ))}
            </div>
            <Button
              size="sm"
              disabled={!readyToSave}
              loading={saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
            >
              <Save size={14} />
              {saved ? '✓ Saved!' : 'Save Attendance'}
            </Button>
          </div>

          <div className="space-y-2">
            {classStudents.map((cs: any) => {
              const student = cs.student
              const current = attendance[cs.studentId] ?? 'present'
              return (
                <div key={cs.studentId} className="flex items-center justify-between py-2.5 border-b border-gray-100 last:border-0">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-700 text-xs font-bold flex items-center justify-center shrink-0">
                      {student?.firstName?.[0]}{student?.lastName?.[0]}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{student?.firstName} {student?.lastName}</p>
                      <p className="text-xs text-gray-400">{student?.studentIdNumber}</p>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    {(Object.keys(statusConfig) as AttStatus[]).map(s => (
                      <button
                        key={s}
                        onClick={() => setStatus(cs.studentId, s)}
                        className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-all ${
                          current === s
                            ? statusConfig[s].color + ' font-semibold shadow-sm'
                            : 'border-gray-200 text-gray-400 hover:border-gray-300'
                        }`}
                      >
                        {statusConfig[s].icon}
                        {statusConfig[s].label}
                      </button>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
      )}

      {classId && classStudents.length === 0 && (
        <Card>
          <p className="text-sm text-gray-400 text-center py-8">No students assigned to this class yet.</p>
        </Card>
      )}
    </div>
  )
}
