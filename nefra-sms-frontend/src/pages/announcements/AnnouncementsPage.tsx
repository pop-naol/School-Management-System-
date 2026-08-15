import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Send, Trash2, Globe, Users, GraduationCap } from 'lucide-react'
import { Card, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import { formatDate } from '@/lib/utils'
import api from '@/lib/axios'

const schema = z.object({
  title:          z.string().min(1),
  content:        z.string().min(1),
  targetAudience: z.string().default('all'),
  expiresAt:      z.string().optional(),
})
type FormData = z.infer<typeof schema>

const audienceOptions = [
  { value: 'all',      label: 'Everyone' },
  { value: 'teachers', label: 'Teachers only' },
  { value: 'students', label: 'Students only' },
  { value: 'parents',  label: 'Parents only' },
  { value: 'staff',    label: 'Staff only' },
]

const audienceIcon: Record<string, React.ReactNode> = {
  all:      <Globe size={14} />,
  teachers: <Users size={14} />,
  students: <GraduationCap size={14} />,
  parents:  <Users size={14} />,
  staff:    <Users size={14} />,
}

export function AnnouncementsPage() {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const [modalOpen, setModalOpen] = useState(false)
  const [filter, setFilter]       = useState<'all' | 'published' | 'draft'>('all')

  const { data: announcements = [], isLoading } = useQuery<any[]>({
    queryKey: ['announcements', filter],
    queryFn: () => api.get(`/announcements${filter === 'published' ? '?published=true' : ''}`).then(r => r.data),
  })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { targetAudience: 'all' },
  })

  const createMutation = useMutation({
    mutationFn: (body: FormData) => api.post('/announcements', body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['announcements'] }); setModalOpen(false); reset() },
  })

  const publishMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/announcements/${id}/publish`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['announcements'] }),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/announcements/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['announcements'] }),
  })

  const filtered = filter === 'draft'
    ? announcements.filter(a => !a.isPublished)
    : filter === 'published'
    ? announcements.filter(a => a.isPublished)
    : announcements

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title={t('nav.announcements')}
          subtitle={`${filtered.length} announcements`}
          action={
            <Button size="sm" onClick={() => setModalOpen(true)}>
              <Plus size={16} /> New Announcement
            </Button>
          }
        />

        {/* Filter tabs */}
        <div className="flex gap-1 mb-5 border-b border-gray-200">
          {(['all', 'published', 'draft'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors capitalize ${
                filter === f
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Announcements list */}
        {isLoading ? (
          <div className="flex justify-center py-10">
            <div className="animate-spin w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-10 text-gray-400">
            <Globe size={36} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">No announcements yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((ann: any) => (
              <div key={ann.id}
                className="rounded-xl border border-gray-200 p-4 hover:border-gray-300 transition-colors">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h3 className="font-semibold text-gray-900">{ann.title}</h3>
                      <Badge
                        label={ann.isPublished ? 'Published' : 'Draft'}
                        color={ann.isPublished ? 'green' : 'gray'}
                      />
                      <span className="flex items-center gap-1 text-xs text-gray-400">
                        {audienceIcon[ann.targetAudience]}
                        <span className="capitalize">{ann.targetAudience}</span>
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 line-clamp-2">{ann.content}</p>
                    <p className="text-xs text-gray-400 mt-2">
                      By {ann.author?.firstName} {ann.author?.lastName} · {formatDate(ann.createdAt)}
                      {ann.expiresAt && ` · Expires ${formatDate(ann.expiresAt)}`}
                    </p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    {!ann.isPublished && (
                      <button
                        onClick={() => publishMutation.mutate(ann.id)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-green-600 bg-green-50 hover:bg-green-100 transition-colors"
                      >
                        <Send size={12} /> Publish
                      </button>
                    )}
                    <button
                      onClick={() => { if (confirm('Delete this announcement?')) deleteMutation.mutate(ann.id) }}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Create modal */}
      <Modal open={modalOpen} onClose={() => { setModalOpen(false); reset() }} title="New Announcement" size="lg">
        <form onSubmit={handleSubmit(d => createMutation.mutate(d))} className="space-y-4">
          <Input label="Title" required error={errors.title?.message} {...register('title')} />
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-gray-700">
              Content <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={5}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="Write your announcement..."
              {...register('content')}
            />
            {errors.content && <p className="text-xs text-red-600">{errors.content.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Target Audience"
              options={audienceOptions}
              {...register('targetAudience')}
            />
            <Input label="Expires At (optional)" type="date" {...register('expiresAt')} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" type="button" onClick={() => { setModalOpen(false); reset() }}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" loading={createMutation.isPending}>
              Save as Draft
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
