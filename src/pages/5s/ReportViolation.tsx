import { useEffect, useRef, useState } from 'react'
import { CircleCheck, ImagePlus, Search, Send, X } from 'lucide-react'
import { employees, employeeById, type Employee } from '@/data/mockEmployees'
import { VIOLATION_GROUPS, type Evidence } from '@/data/mock5S'
import { submitReport, useReports } from '@/store/fiveS'
import { useCurrentUser } from '@/store/session'
import { fmtDateTime } from '@/lib/date'
import { btn, Card, ItemChips, Media, StatusBadge } from './components'

const MAX_FILE_MB = 50

// Đổi người dùng demo → form được tạo mới
export default function ReportViolationPage() {
  const me = useCurrentUser()
  return <ReportViolation key={me.id} />
}

function ReportViolation() {
  const me = useCurrentUser()
  const reports = useReports()

  const [violatorId, setViolatorId] = useState<string | null>(null)
  const [itemIds, setItemIds] = useState<number[]>([])
  const [files, setFiles] = useState<Evidence[]>([])
  const [note, setNote] = useState('')
  const [touched, setTouched] = useState(false)
  const [fileError, setFileError] = useState('')
  const [done, setDone] = useState(false)

  const errors = {
    violator: !violatorId && 'Vui lòng chọn người vi phạm',
    items: itemIds.length === 0 && 'Vui lòng chọn ít nhất 1 hạng mục vi phạm',
    files: files.length === 0 && 'Vui lòng tải lên ít nhất 1 ảnh hoặc video làm bằng chứng',
  }
  const valid = !errors.violator && !errors.items && !errors.files

  function reset(keepDone = false) {
    setViolatorId(null)
    setItemIds([])
    setFiles([])
    setNote('')
    setTouched(false)
    setFileError('')
    if (!keepDone) setDone(false)
  }

  function toggleItem(id: number) {
    setItemIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id].sort((a, b) => a - b)))
  }

  function addFiles(list: FileList | null) {
    if (!list) return
    const rejected: string[] = []
    const added: Evidence[] = []
    for (const f of Array.from(list)) {
      const type = f.type.startsWith('image/') ? 'image' : f.type.startsWith('video/') ? 'video' : null
      if (!type || f.size > MAX_FILE_MB * 1024 * 1024) {
        rejected.push(f.name)
        continue
      }
      added.push({ id: crypto.randomUUID(), type, name: f.name, url: URL.createObjectURL(f) })
    }
    setFiles((fs) => [...fs, ...added])
    setFileError(rejected.length ? `Bỏ qua ${rejected.join(', ')}: chỉ nhận ảnh/video tối đa ${MAX_FILE_MB}MB` : '')
  }

  function removeFile(id: string) {
    setFiles((fs) => {
      const f = fs.find((x) => x.id === id)
      if (f) URL.revokeObjectURL(f.url)
      return fs.filter((x) => x.id !== id)
    })
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (!valid) return
    submitReport({ reporterId: me.id, violatorId: violatorId!, itemIds, evidence: files, note: note.trim() || undefined })
    reset(true)
    setDone(true)
  }

  const myReports = reports.filter((r) => r.reporterId === me.id)

  return (
    <div>
      <h1 className="mb-6 mt-1.5 text-xl font-bold">Báo lỗi 5S</h1>

      {done && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
          <CircleCheck className="h-5 w-5" />
          Đã gửi báo cáo đến HR. Lỗi chỉ được tính cho người vi phạm sau khi HR xác nhận.
          <button className="ml-auto text-green-700/70 hover:text-green-800" onClick={() => setDone(false)} aria-label="Đóng">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <form onSubmit={onSubmit}>
        <Card>
          <div className="space-y-6 px-6 py-5">
            <Field label="Người vi phạm" error={touched && errors.violator}>
              <EmployeePicker value={violatorId} onChange={setViolatorId} excludeId={me.id} />
            </Field>

            <Field label="Hạng mục vi phạm" error={touched && errors.items}>
              <div className="grid grid-cols-2 gap-6">
                {VIOLATION_GROUPS.map((g) => (
                  <div key={g.key}>
                    <div className="mb-2 text-xs font-semibold uppercase text-gray-500">{g.title}</div>
                    <div className="space-y-1">
                      {g.items.map((it) => (
                        <label
                          key={it.id}
                          className={`flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2 ${
                            itemIds.includes(it.id) ? 'border-brand bg-blue-50/50' : 'border-gray-200 hover:bg-gray-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            className="h-4 w-4 accent-brand"
                            checked={itemIds.includes(it.id)}
                            onChange={() => toggleItem(it.id)}
                          />
                          <span>
                            {it.id}. {it.name}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Field>

            <Field label="Ảnh / video bằng chứng" error={(touched && errors.files) || fileError}>
              <div className="flex flex-wrap gap-3">
                {files.map((f) => (
                  <div key={f.id} className="relative h-24 w-24 overflow-hidden rounded-md border border-gray-200 bg-gray-100">
                    <Media ev={f} thumb />
                    <button
                      type="button"
                      onClick={() => removeFile(f.id)}
                      className="absolute right-1 top-1 rounded-full bg-black/60 p-0.5 text-white hover:bg-black/80"
                      aria-label={`Xoá ${f.name}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                <label className="grid h-24 w-24 cursor-pointer place-items-center rounded-md border-2 border-dashed border-gray-300 text-gray-500 hover:border-brand hover:text-brand">
                  <div className="flex flex-col items-center gap-1 text-xs">
                    <ImagePlus className="h-6 w-6" />
                    Tải lên
                  </div>
                  <input
                    type="file"
                    accept="image/*,video/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      addFiles(e.target.files)
                      e.target.value = ''
                    }}
                  />
                </label>
              </div>
            </Field>

            <Field label="Mô tả thêm" optional>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                placeholder="Vị trí, thời điểm, chi tiết vi phạm…"
                className="w-full rounded-md border border-gray-300 px-3 py-2 outline-none focus:border-brand focus:ring-1 focus:ring-brand"
              />
            </Field>
          </div>
          <div className="flex justify-end gap-2 border-t border-gray-100 px-6 py-4">
            <button
              type="button"
              className={btn.secondary}
              onClick={() => {
                files.forEach((f) => URL.revokeObjectURL(f.url))
                reset()
              }}
            >
              Làm mới
            </button>
            <button type="submit" className={btn.primary}>
              <Send className="h-4 w-4" />
              Gửi HR
            </button>
          </div>
        </Card>
      </form>

      <Card title={`Báo cáo tôi đã gửi (${myReports.length})`} className="mt-6">
        {myReports.length === 0 ? (
          <p className="px-6 py-10 text-center text-gray-500">Chưa có báo cáo nào.</p>
        ) : (
          <table className="w-full text-left">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-6 py-3 font-semibold">Thời gian</th>
                <th className="px-3 py-3 font-semibold">Người vi phạm</th>
                <th className="px-3 py-3 font-semibold">Hạng mục</th>
                <th className="px-6 py-3 font-semibold">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {myReports.map((r) => (
                <tr key={r.id} className="align-top">
                  <td className="whitespace-nowrap px-6 py-3 text-gray-600">{fmtDateTime(r.createdAt)}</td>
                  <td className="px-3 py-3">
                    <div className="font-medium">{employeeById(r.violatorId)?.name}</div>
                    <div className="text-xs text-gray-500">{r.team}</div>
                  </td>
                  <td className="px-3 py-3">
                    <ItemChips ids={r.itemIds} />
                  </td>
                  <td className="px-6 py-3">
                    <StatusBadge status={r.status} />
                    {r.rejectReason && <div className="mt-1 text-xs text-gray-500">Lý do: {r.rejectReason}</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  )
}

function Field({ label, error, optional, children }: {
  label: string
  error?: string | false
  optional?: boolean
  children: React.ReactNode
}) {
  return (
    <div>
      <div className="mb-2 text-sm font-semibold">
        {label} {optional ? <span className="font-normal text-gray-400">(không bắt buộc)</span> : <span className="text-red-600">*</span>}
      </div>
      {children}
      {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
    </div>
  )
}

function EmployeePicker({ value, onChange, excludeId }: {
  value: string | null
  onChange: (id: string | null) => void
  excludeId: string
}) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const selected = value ? employeeById(value) : undefined

  useEffect(() => {
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [])

  const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase()
  const options = employees.filter(
    (e: Employee) => e.id !== excludeId && (norm(e.name).includes(norm(q)) || norm(e.team).includes(norm(q))),
  )

  if (selected)
    return (
      <div className="flex w-[420px] items-center gap-3 rounded-md border border-gray-300 px-3 py-2">
        <div className="min-w-0 flex-1">
          <div className="font-medium">{selected.name}</div>
          <div className="text-xs text-gray-500">{selected.team}</div>
        </div>
        <button type="button" className="text-gray-400 hover:text-gray-700" onClick={() => onChange(null)} aria-label="Bỏ chọn">
          <X className="h-4 w-4" />
        </button>
      </div>
    )

  return (
    <div ref={ref} className="relative w-[420px]">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
      <input
        value={q}
        onChange={(e) => {
          setQ(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        placeholder="Tìm theo tên hoặc team…"
        className="w-full rounded-md border border-gray-300 py-2 pl-9 pr-3 outline-none focus:border-brand focus:ring-1 focus:ring-brand"
      />
      {open && (
        <ul className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-md border border-gray-200 bg-white py-1 shadow-lg">
          {options.length === 0 && <li className="px-3 py-2 text-gray-500">Không tìm thấy</li>}
          {options.map((e) => (
            <li key={e.id}>
              <button
                type="button"
                className="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-gray-50"
                onClick={() => {
                  onChange(e.id)
                  setQ('')
                  setOpen(false)
                }}
              >
                <span>{e.name}</span>
                <span className="text-xs text-gray-500">{e.team}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
