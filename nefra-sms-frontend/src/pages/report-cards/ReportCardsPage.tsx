import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { FileText, RefreshCw, Globe, Star } from 'lucide-react'
import { Card, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Select'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import api from '@/lib/axios'
import type { Class, Semester, AcademicYear } from '@/types'

export function ReportCardsPage() {
  const { t } = useTranslation()
  const qc = useQueryClient()

  const [classId, setClassId]       = useState('')
  const [semesterId, setSemesterId]  = useState('')
  const [yearId, setYearId]          = useState('')
  const [selectedCard, setSelectedCard] = useState<any>(null)
  const [detailOpen, setDetailOpen]  = useState(false)

  const { data: classes = [] }   = useQuery<Class[]>({ queryKey: ['classes'], queryFn: () => api.get('/classes').then(r => r.data) })
  const { data: semesters = [] } = useQuery<Semester[]>({ queryKey: ['semesters'], queryFn: () => api.get('/school/semesters').then(r => r.data) })
  const { data: years = [] }     = useQuery<AcademicYear[]>({ queryKey: ['academic-years'], queryFn: () => api.get('/school/academic-years').then(r => r.data) })

  const { data: cards = [], isLoading } = useQuery({
    queryKey: ['report-cards', classId, semesterId],
    queryFn: () => api.get(`/report-cards/class/${classId}?semesterId=${semesterId}`).then(r => r.data),
    enabled: !!classId && !!semesterId,
  })

  const { data: cardDetail } = useQuery({
    queryKey: ['report-card-detail', selectedCard?.studentId, semesterId],
    queryFn: () => api.get(`/report-cards/student/${selectedCard.studentId}?semesterId=${semesterId}`).then(r => r.data),
    enabled: !!selectedCard && detailOpen,
  })

  const generateMutation = useMutation({
    mutationFn: () => api.post('/report-cards/generate', { classId, semesterId, academicYearId: yearId }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['report-cards'] }),
  })

  const publishMutation = useMutation({
    mutationFn: () => api.post(`/report-cards/class/${classId}/publish?semesterId=${semesterId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['report-cards'] }),
  })

  const gradeColor = (pct: number) => {
    if (pct >= 80) return 'green'
    if (pct >= 60) return 'blue'
    if (pct >= 50) return 'yellow'
    return 'red'
  }

  return (
    <div className="space-y-5">
      {/* Filters */}
      <Card>
        <CardHeader title="Report Cards" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Select options={classes.map(c => ({ value: c.id, label: c.name }))} placeholder="Select class"
            value={classId} onChange={e => setClassId(e.target.value)} label="Class" />
          <Select options={semesters.map(s => ({ value: s.id, label: s.name }))} placeholder="Select semester"
            value={semesterId} onChange={e => setSemesterId(e.target.value)} label="Semester" />
          <Select options={years.map(y => ({ value: y.id, label: y.name }))} placeholder="Select year"
            value={yearId} onChange={e => setYearId(e.target.value)} label="Academic Year" />
          <div className="flex items-end gap-2">
            <Button
              size="sm" variant="outline"
              disabled={!classId || !semesterId || !yearId}
              loading={generateMutation.isPending}
              onClick={() => generateMutation.mutate()}
            >
              <RefreshCw size={14} /> Generate
            </Button>
            <Button
              size="sm"
              disabled={!classId || !semesterId || cards.length === 0}
              loading={publishMutation.isPending}
              onClick={() => publishMutation.mutate()}
            >
              <Globe size={14} /> Publish
            </Button>
          </div>
        </div>
      </Card>

      {/* Cards list */}
      <Card padding={false}>
        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full" />
          </div>
        ) : !classId || !semesterId ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <FileText size={40} className="mb-3 opacity-30" />
            <p className="text-sm">Select a class and semester to view report cards</p>
          </div>
        ) : cards.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <FileText size={40} className="mb-3 opacity-30" />
            <p className="text-sm">No report cards yet. Click Generate to create them.</p>
          </div>
        ) : (
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rank</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Average</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {cards.map((card: any) => (
                <tr key={card.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      {card.rankInClass === 1 && <Star size={14} className="text-yellow-500 fill-yellow-400" />}
                      <span className="font-medium">#{card.rankInClass ?? '—'}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-700 text-xs font-bold flex items-center justify-center">
                        {card.student?.firstName?.[0]}{card.student?.lastName?.[0]}
                      </div>
                      <div>
                        <p className="font-medium">{card.student?.firstName} {card.student?.lastName}</p>
                        <p className="text-xs text-gray-400">{card.student?.studentIdNumber}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {card.totalAverage !== null ? (
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{Number(card.totalAverage).toFixed(1)}%</span>
                        <Badge label={card.totalAverage >= 80 ? 'A' : card.totalAverage >= 70 ? 'B' : card.totalAverage >= 60 ? 'C' : card.totalAverage >= 50 ? 'D' : 'F'}
                          color={gradeColor(card.totalAverage) as any} />
                      </div>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <Badge label={card.isPublished ? 'Published' : 'Draft'} color={card.isPublished ? 'green' : 'gray'} />
                  </td>
                  <td className="px-4 py-3">
                    <Button size="sm" variant="outline" onClick={() => { setSelectedCard(card); setDetailOpen(true) }}>
                      View
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {/* Detail Modal */}
      <Modal open={detailOpen} onClose={() => setDetailOpen(false)} title="Report Card" size="xl">
        {!cardDetail ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full" />
          </div>
        ) : (
          <div className="space-y-4">
            {/* Student info */}
            <div className="flex items-center gap-4 pb-4 border-b border-gray-200">
              <div className="w-12 h-12 rounded-xl bg-primary-100 text-primary-700 font-bold text-lg flex items-center justify-center">
                {cardDetail.student?.firstName?.[0]}{cardDetail.student?.lastName?.[0]}
              </div>
              <div>
                <p className="font-semibold text-lg">{cardDetail.student?.firstName} {cardDetail.student?.lastName}</p>
                <p className="text-sm text-gray-500">{cardDetail.student?.studentIdNumber} · {cardDetail.semester?.name} · {cardDetail.academicYear?.name}</p>
              </div>
              <div className="ml-auto text-right">
                <p className="text-2xl font-bold text-primary-700">{Number(cardDetail.totalAverage)?.toFixed(1)}%</p>
                <p className="text-sm text-gray-500">Rank #{cardDetail.rankInClass}</p>
              </div>
            </div>

            {/* Subject breakdown */}
            <div className="space-y-3">
              {cardDetail.subjects?.map((s: any) => (
                <div key={s.subject?.id} className="rounded-lg border border-gray-200 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-2.5 bg-gray-50">
                    <span className="font-medium text-sm">{s.subject?.name}</span>
                    {s.finalPercentage !== null && (
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">{s.finalPercentage?.toFixed(1)}%</span>
                        <Badge label={s.finalPercentage >= 80 ? 'A' : s.finalPercentage >= 70 ? 'B' : s.finalPercentage >= 60 ? 'C' : s.finalPercentage >= 50 ? 'D' : 'F'}
                          color={gradeColor(s.finalPercentage) as any} />
                      </div>
                    )}
                  </div>
                  <div className="divide-y divide-gray-100">
                    {s.exams?.map((e: any) => (
                      <div key={e.examName} className="flex items-center justify-between px-4 py-2 text-sm">
                        <span className="text-gray-600">{e.examName} <span className="text-gray-400">({e.weight}%)</span></span>
                        <div className="flex items-center gap-3">
                          {e.marksObtained !== null ? (
                            <>
                              <span>{e.marksObtained}/{e.totalMarks}</span>
                              <span className="text-gray-400">{e.percentage?.toFixed(1)}%</span>
                              <Badge label={e.gradeLetter} color={gradeColor(e.percentage) as any} />
                            </>
                          ) : <span className="text-gray-400">Not entered</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Comments */}
            {(cardDetail.homeroomTeacherComment || cardDetail.principalComment) && (
              <div className="pt-3 border-t border-gray-200 space-y-2">
                {cardDetail.homeroomTeacherComment && (
                  <div className="rounded-lg bg-blue-50 px-4 py-3">
                    <p className="text-xs font-medium text-blue-700 mb-1">Homeroom Teacher Comment</p>
                    <p className="text-sm text-blue-900">{cardDetail.homeroomTeacherComment}</p>
                  </div>
                )}
                {cardDetail.principalComment && (
                  <div className="rounded-lg bg-purple-50 px-4 py-3">
                    <p className="text-xs font-medium text-purple-700 mb-1">Principal Comment</p>
                    <p className="text-sm text-purple-900">{cardDetail.principalComment}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
