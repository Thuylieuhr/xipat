import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Armchair, ArrowLeft, ArrowRight, Camera, Check, ChevronRight, CircleCheck, Coffee, ImagePlus, Search, Send, TriangleAlert, X,
} from 'lucide-react'
import { employees, employeeById, TEAMS } from '@/data/mockEmployees'
import { VIOLATION_GROUPS, violationErrorById, type Evidence, type ViolationReport } from '@/data/mock5S'
import { submitReport, useReports, type ReportTarget } from '@/store/fiveS'
import { useCurrentUser } from '@/store/session'
import { fmtDateTime, toInputDateTime } from '@/lib/date'
import { creditedErrors, duplicatesOf, previewImpact, SCORE } from '@/lib/score'
import { btn, Card, ErrorChips, Media, StatusBadge, Violator } from './components'

const MAX_FILE_MB = 50
const STEPS = ['Ảnh / video', 'Khu vực', 'Lỗi', 'Người vi phạm', 'Xem lại và gửi']
const REVIEW = STEPS.length - 1
const GROUP_UI = {
  A: { icon: Armchair, hint: 'Bàn, ghế, gầm bàn, dây cáp, màn hình', cls: 'bg-blue-50 text-blue-600' },
  B: { icon: Coffee, hint: 'Pantry, phòng họp, tủ lạnh, giày dép, bồn rửa', cls: 'bg-violet-50 text-violet-600' },
}

const bigBtn = 'min-h-12 flex-1 justify-center md:min-h-0 md:flex-none '

// Đổi người dùng demo → form được tạo mới
export default function ReportViolationPage() {
  const me = useCurrentUser()
  const [round, setRound] = useState(0) // tăng lên để mở form mới
  const [done, setDone] = useState(false)

  return (
    <div className="mx-auto max-w-[760px]">
      <h1 className="mb-4 mt-1.5 text-xl font-bold md:mb-6">Báo lỗi 5S</h1>
      {done ? (
        <Card>
          <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
            <CircleCheck className="h-14 w-14 text-green-600" />
            <div className="text-lg font-bold">Đã gửi báo cáo đến HR</div>
            <p className="text-gray-600">Lỗi chỉ được tính sau khi HR xác nhận.</p>
            <div className="mt-3 flex w-full flex-col gap-2 md:w-auto md:flex-row">
              <button className={btn.primary + ' ' + bigBtn} onClick={() => setDone(false)}>
                <Camera className="h-4 w-4" /> Báo lỗi khác
              </button>
              <Link to="/5s/overview" className={btn.secondary + ' ' + bigBtn}>Về tổng quan</Link>
            </div>
          </div>
        </Card>
      ) : (
        <Wizard
          key={`${me.id}-${round}`}
          onDone={() => {
            setRound((n) => n + 1)
            setDone(true)
          }}
        />
      )}
      <MyReports key={me.id} />
    </div>
  )
}

function Wizard({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0)
  const [files, setFiles] = useState<Evidence[]>([])
  const [fileError, setFileError] = useState('')
  const [group, setGroup] = useState<'A' | 'B' | null>(null)
  const [errorIds, setErrorIds] = useState<string[]>([])
  const [target, setTarget] = useState<ReportTarget | null>(null)
  const [occurredAt, setOccurredAt] = useState('') // giá trị ô nhập; trống = lúc gửi
  const [note, setNote] = useState('')

  const ready = [files.length > 0, !!group, errorIds.length > 0, !!target]
  // Bước xa nhất được phép mở = bước đầu tiên còn thiếu
  const firstMissing = ready.includes(false) ? ready.indexOf(false) : REVIEW

  const go = (n: number) => {
    setStep(n)
    window.scrollTo(0, 0)
  }
  /** Sang bước còn thiếu tiếp theo; đã đủ hết (đang sửa lại từ bước cuối) thì về thẳng màn xem lại */
  const next = () => go(firstMissing > step ? firstMissing : step + 1)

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

  function removeFile(f: Evidence) {
    URL.revokeObjectURL(f.url)
    setFiles((fs) => fs.filter((x) => x.id !== f.id))
  }

  function pickGroup(g: 'A' | 'B') {
    if (g === group) return next()
    setGroup(g)
    setErrorIds([]) // lỗi đã chọn thuộc phần kia
    go(2)
  }

  function pickTarget(t: ReportTarget) {
    setTarget(t)
    go(REVIEW)
  }

  return (
    <Card>
      <div className="border-b border-gray-100 px-4 py-3 md:px-6">
        <div className="flex gap-1.5">
          {STEPS.map((s, i) => (
            <button
              key={s}
              type="button"
              disabled={i > firstMissing}
              onClick={() => go(i)}
              aria-label={`Bước ${i + 1}: ${s}`}
              aria-current={i === step ? 'step' : undefined}
              className="flex-1 py-1.5"
            >
              <span className={`block h-1.5 rounded-full ${i <= step ? 'bg-brand' : 'bg-gray-200'}`} />
            </button>
          ))}
        </div>
        <h2 className="mt-1 text-base font-semibold">
          <span className="font-normal text-gray-500">Bước {step + 1}/{STEPS.length}:</span> {STEPS[step]}
        </h2>
      </div>

      <div className="px-4 py-4 md:px-6 md:py-5">
        {step === 0 && <PhotoStep files={files} error={fileError} onAdd={addFiles} onRemove={removeFile} />}
        {step === 1 && (
          <div className="grid gap-3 md:grid-cols-2">
            {VIOLATION_GROUPS.map((g) => {
              const { icon: Icon, hint, cls } = GROUP_UI[g.key]
              return (
                <button
                  key={g.key}
                  type="button"
                  onClick={() => pickGroup(g.key)}
                  className={`flex items-center gap-4 rounded-xl border-2 p-4 text-left md:p-5 ${
                    group === g.key ? 'border-brand bg-blue-50/50' : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <span className={`grid h-14 w-14 flex-none place-items-center rounded-xl ${cls}`}>
                    <Icon className="h-7 w-7" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-semibold">{g.title.replace(/ \(.*\)$/, '')}</span>
                    <span className="mt-0.5 block text-[13px] text-gray-500">{hint}</span>
                  </span>
                  <ChevronRight className="h-5 w-5 flex-none text-gray-400" />
                </button>
              )
            })}
          </div>
        )}
        {step === 2 && (
          <ErrorStep
            group={group!}
            value={errorIds}
            onToggle={(id) => setErrorIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))}
          />
        )}
        {step === 3 && <TargetStep value={target} onPick={pickTarget} />}
        {step === REVIEW && target && (
          <ReviewStep
            {...{ files, errorIds, target, occurredAt, note, group: group! }}
            onOccurredAt={setOccurredAt}
            onNote={setNote}
            onEdit={go}
            onDone={onDone}
          />
        )}
      </div>

      {step < REVIEW && (
        <div className="sticky bottom-0 flex gap-2 rounded-b-lg border-t border-gray-100 bg-white px-4 py-3 md:justify-end md:px-6">
          {step > 0 && (
            <button type="button" className={btn.secondary + ' min-h-12 md:min-h-0'} onClick={() => go(step - 1)}>
              <ArrowLeft className="h-4 w-4" /> Quay lại
            </button>
          )}
          {/* Bước khu vực và bước người: bấm chọn là tự sang bước sau */}
          {(step === 0 || step === 2 || ready[step]) && (
            <button type="button" className={btn.primary + ' ' + bigBtn} disabled={!ready[step]} onClick={next}>
              Tiếp tục{step === 2 && errorIds.length > 0 && ` (${errorIds.length} lỗi)`} <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      )}
    </Card>
  )
}

// ---------- Bước 1: ảnh ----------

function PhotoStep({ files, error, onAdd, onRemove }: {
  files: Evidence[]
  error: string
  onAdd: (list: FileList | null) => void
  onRemove: (f: Evidence) => void
}) {
  const input = (props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <input
      type="file"
      className="sr-only"
      onChange={(e) => {
        onAdd(e.target.files)
        e.target.value = ''
      }}
      {...props}
    />
  )
  const tile = 'flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 px-2 text-center text-[15px] font-semibold focus-within:ring-2 focus-within:ring-brand/40 '
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-1">
        {/* capture mở thẳng camera, chỉ có tác dụng trên điện thoại */}
        <label className={tile + 'border-brand bg-brand text-white md:hidden'}>
          <Camera className="h-8 w-8" />
          Chụp ảnh
          {input({ accept: 'image/*', capture: 'environment' })}
        </label>
        <label className={tile + 'border-dashed border-gray-300 text-gray-700 hover:border-brand hover:text-brand'}>
          <ImagePlus className="h-8 w-8" />
          Tải ảnh / video lên
          {input({ accept: 'image/*,video/*', multiple: true })}
        </label>
      </div>
      {files.length > 0 && (
        <div className="mt-4 grid grid-cols-3 gap-2 md:grid-cols-6">
          {files.map((f) => (
            <div key={f.id} className="relative aspect-square overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
              <Media ev={f} thumb />
              <button
                type="button"
                onClick={() => onRemove(f)}
                className="absolute right-1 top-1 rounded-full bg-black/60 p-1.5 text-white hover:bg-black/80"
                aria-label={`Xoá ${f.name}`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
      <p className={`mt-3 text-[13px] ${error ? 'text-red-600' : 'text-gray-500'}`}>{error || 'Cần ít nhất 1 ảnh hoặc video làm bằng chứng.'}</p>
    </div>
  )
}

// ---------- Bước 3: lỗi ----------

function ErrorStep({ group, value, onToggle }: { group: 'A' | 'B'; value: string[]; onToggle: (id: string) => void }) {
  const g = VIOLATION_GROUPS.find((x) => x.key === group)!
  return (
    <div className="space-y-4">
      <p className="text-[13px] text-gray-500">{g.title}. Chọn được nhiều lỗi.</p>
      {g.items.map((it) => (
        <div key={it.id}>
          <div className="mb-1.5 text-[13px] font-medium text-gray-600" title={it.standards.join('\n')}>
            {it.id}. {it.name}
          </div>
          <div className="space-y-1.5">
            {it.errors.map((e) => (
              <label
                key={e.id}
                className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 md:min-h-0 ${
                  value.includes(e.id) ? 'border-brand bg-blue-50/50' : 'border-gray-200 hover:bg-gray-50'
                }`}
              >
                <input
                  type="checkbox"
                  className="h-5 w-5 flex-none accent-brand"
                  checked={value.includes(e.id)}
                  onChange={() => onToggle(e.id)}
                />
                <span className="flex-1 text-[15px] md:text-sm">{e.name}</span>
                <span className="whitespace-nowrap text-xs font-semibold text-red-600">−{e.minus}đ</span>
              </label>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

// ---------- Bước 4: người / team ----------

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase()

function TargetStep({ value, onPick }: { value: ReportTarget | null; onPick: (t: ReportTarget) => void }) {
  const me = useCurrentUser()
  const [unknown, setUnknown] = useState(!!value && 'team' in value)
  const [q, setQ] = useState('')
  const people = employees.filter((e) => e.id !== me.id && (norm(e.name).includes(norm(q)) || norm(e.team).includes(norm(q))))

  const row = (key: string, selected: boolean, onClick: () => void, title: string, sub?: string) => (
    <li key={key}>
      <button
        type="button"
        onClick={onClick}
        className={`flex min-h-12 w-full items-center gap-3 px-3 py-2 text-left hover:bg-gray-50 ${selected ? 'bg-blue-50/60' : ''}`}
      >
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-medium md:text-sm">{title}</span>
          {sub && <span className="block text-xs text-gray-500">{sub}</span>}
        </span>
        {selected ? <Check className="h-5 w-5 text-brand" /> : <ChevronRight className="h-4 w-4 text-gray-300" />}
      </button>
    </li>
  )

  return (
    <div>
      <div className="mb-3 grid grid-cols-2 rounded-lg bg-gray-100 p-1">
        {[
          { v: false, label: 'Biết người' },
          { v: true, label: 'Không rõ ai' },
        ].map((o) => (
          <button
            key={o.label}
            type="button"
            aria-pressed={unknown === o.v}
            onClick={() => setUnknown(o.v)}
            className={`min-h-10 rounded-md text-sm font-medium ${unknown === o.v ? 'bg-white text-brand shadow-sm' : 'text-gray-600'}`}
          >
            {o.label}
          </button>
        ))}
      </div>

      {unknown ? (
        <>
          <p className="mb-2 text-[13px] text-gray-500">Chọn team vi phạm, lỗi được tính chung cho team.</p>
          <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
            {TEAMS.map((t) => row(t, !!value && 'team' in value && value.team === t, () => onPick({ team: t }), t))}
          </ul>
        </>
      ) : (
        <>
          <div className="relative mb-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            {/* Cỡ chữ 16px trên điện thoại để iOS không tự phóng to trang */}
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm theo tên hoặc team…"
              className="w-full rounded-lg border border-gray-300 py-2.5 pl-9 pr-3 text-base outline-none focus:border-brand focus:ring-1 focus:ring-brand md:text-sm"
            />
          </div>
          <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200 md:max-h-[420px] md:overflow-y-auto">
            {people.length === 0 && <li className="px-3 py-4 text-gray-500">Không tìm thấy</li>}
            {people.map((e) =>
              row(e.id, !!value && 'violatorId' in value && value.violatorId === e.id, () => onPick({ violatorId: e.id }), e.name, e.team),
            )}
          </ul>
        </>
      )}
    </div>
  )
}

// ---------- Bước 5: xem lại ----------

function ReviewStep({ files, group, errorIds, target, occurredAt, note, onOccurredAt, onNote, onEdit, onDone }: {
  files: Evidence[]
  group: 'A' | 'B'
  errorIds: string[]
  target: ReportTarget
  occurredAt: string
  note: string
  onOccurredAt: (v: string) => void
  onNote: (v: string) => void
  onEdit: (step: number) => void
  onDone: () => void
}) {
  const me = useCurrentUser()
  const reports = useReports()
  const now = new Date()
  const future = !!occurredAt && new Date(occurredAt) > now
  const violator = 'violatorId' in target ? employeeById(target.violatorId)! : undefined
  const team = 'team' in target ? target.team : violator!.team

  const draft: ViolationReport = {
    id: 'draft',
    reporterId: me.id,
    violatorId: violator?.id,
    team,
    errorIds,
    evidence: files,
    occurredAt: (occurredAt ? new Date(occurredAt) : now).toISOString(),
    createdAt: now.toISOString(),
    status: 'pending',
  }
  const dup = errorIds.filter((id) => duplicatesOf(draft, reports).some((d) => d.errorIds.includes(id)))
  const fresh = errorIds.filter((id) => !dup.includes(id))
  const impact = previewImpact({ ...draft, errorIds: fresh }, reports)

  function submit() {
    if (future) return
    submitReport({
      reporterId: me.id,
      target,
      errorIds,
      evidence: files,
      note: note.trim() || undefined,
      occurredAt: occurredAt ? draft.occurredAt : undefined,
    })
    onDone()
  }

  const row = (step: number, label: string, content: React.ReactNode) => (
    <div className="flex items-start gap-3 py-3">
      <div className="min-w-0 flex-1">
        <div className="mb-1 text-xs text-gray-500">{label}</div>
        {content}
      </div>
      <button type="button" className="-m-2 p-2 text-[13px] font-medium text-brand hover:underline" onClick={() => onEdit(step)} aria-label={`Sửa ${label}`}>
        Sửa
      </button>
    </div>
  )
  const field = 'mt-1.5 w-full rounded-lg border bg-white px-3 py-2.5 text-base outline-none focus:border-brand focus:ring-1 focus:ring-brand md:text-sm '

  return (
    <div>
      {/* Để trên cùng: trên điện thoại phần dưới bị thanh nút Gửi che */}
      {dup.length > 0 && (
        <div role="alert" className="mb-4 flex gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-3 text-[13px] text-amber-900">
          <TriangleAlert className="h-5 w-5 flex-none text-amber-600" />
          <div>
            <b>Lỗi này đã có người báo trong cùng ngày:</b> {dup.map((id) => violationErrorById(id).name).join('; ')} ({violator?.name ?? team}).
            <div className="mt-1">Bạn vẫn gửi được, nhưng điểm chỉ tính 1 lần và cộng cho team báo trước.</div>
          </div>
        </div>
      )}

      <div className="-mt-3 divide-y divide-gray-100">
        {row(0, 'Ảnh / video',
          <div className="flex flex-wrap gap-2">
            {files.map((f) => (
              <div key={f.id} className="relative h-16 w-16 overflow-hidden rounded-md border border-gray-200 bg-gray-100">
                <Media ev={f} thumb />
              </div>
            ))}
          </div>)}
        {row(1, 'Khu vực', <div className="font-medium">{VIOLATION_GROUPS.find((g) => g.key === group)!.title}</div>)}
        {row(2, 'Lỗi', <ErrorChips ids={errorIds} repeated={impact.repeated} />)}
        {row(3, 'Người vi phạm', <Violator report={draft} />)}
      </div>

      <div className="mt-1 grid gap-4 border-t border-gray-100 pt-4">
        <label className="block text-sm font-semibold">
          Thời gian vi phạm
          <input
            type="datetime-local"
            value={occurredAt || toInputDateTime(now)}
            max={toInputDateTime(now)}
            onChange={(e) => onOccurredAt(e.target.value)}
            className={field + 'min-h-12 font-normal md:min-h-0 md:max-w-[260px] md:block ' + (future ? 'border-red-400' : 'border-gray-300')}
          />
          <span className={`mt-1 block text-xs font-normal ${future ? 'text-red-600' : 'text-gray-500'}`}>
            {future ? 'Không chọn được thời gian trong tương lai' : 'Điểm được tính theo ngày vi phạm, không theo ngày gửi.'}
          </span>
        </label>
        <label className="block text-sm font-semibold">
          <span>Mô tả <span className="font-normal text-gray-400">(không bắt buộc)</span></span>
          <textarea
            value={note}
            onChange={(e) => onNote(e.target.value)}
            rows={2}
            placeholder="Vị trí, chi tiết vi phạm…"
            className={field + 'border-gray-300 font-normal'}
          />
        </label>
      </div>

      {fresh.length > 0 && (
        <p className="mt-4 rounded-lg bg-gray-50 px-3 py-2.5 text-[13px] text-gray-700">
          Khi HR xác nhận: {team} bị trừ <b className="text-red-600">{impact.minus} điểm</b>
          {impact.repeated.length > 0 && ` (tái phạm trong quý, trừ ×${SCORE.repeatFactor})`}
          {team === me.team ? (
            '. Báo lỗi của chính team mình nên không được cộng điểm.'
          ) : (
            <>, {me.team} được cộng <b className="text-green-700">{impact.plus} điểm</b>.</>
          )}
        </p>
      )}

      <div className="sticky bottom-0 -mx-4 -mb-4 mt-4 flex gap-2 rounded-b-lg border-t border-gray-100 bg-white px-4 py-3 md:-mx-6 md:-mb-5 md:justify-end md:px-6">
        <button type="button" className={btn.secondary + ' min-h-12 md:min-h-0'} onClick={() => onEdit(3)}>
          <ArrowLeft className="h-4 w-4" /> Quay lại
        </button>
        <button type="button" className={btn.primary + ' ' + bigBtn} disabled={future} onClick={submit}>
          <Send className="h-4 w-4" /> {fresh.length === 0 ? 'Vẫn gửi HR' : 'Gửi HR'}
        </button>
      </div>
    </div>
  )
}

// ---------- Báo cáo đã gửi ----------

const PAGE = 5

function MyReports() {
  const me = useCurrentUser()
  const reports = useReports()
  const [all, setAll] = useState(false)
  const mine = reports.filter((r) => r.reporterId === me.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  return (
    <Card title={`Báo cáo tôi đã gửi (${mine.length})`} className="mt-6">
      {mine.length === 0 && <p className="px-6 py-10 text-center text-gray-500">Chưa có báo cáo nào.</p>}
      <ul className="divide-y divide-gray-100">
        {(all ? mine : mine.slice(0, PAGE)).map((r) => (
          <li key={r.id} className="space-y-2 px-4 py-3 md:px-6">
            <div className="flex items-start justify-between gap-3">
              <div><Violator report={r} /></div>
              <StatusBadge status={r.status} />
            </div>
            <ErrorChips ids={r.errorIds} />
            <div className="text-xs text-gray-500">
              Vi phạm lúc {fmtDateTime(r.occurredAt)}
              {r.rejectReason && <> · Lý do từ chối: {r.rejectReason}</>}
              {r.status === 'confirmed' && creditedErrors(r, reports).length < r.errorIds.length && (
                <> · Có lỗi không được cộng điểm vì trùng báo cáo khác</>
              )}
            </div>
          </li>
        ))}
      </ul>
      {mine.length > PAGE && (
        <div className="border-t border-gray-100 px-6 py-3 text-center">
          <button className="text-sm font-medium text-brand hover:underline" onClick={() => setAll(!all)}>
            {all ? 'Thu gọn' : `Xem tất cả ${mine.length} báo cáo`}
          </button>
        </div>
      )}
    </Card>
  )
}
