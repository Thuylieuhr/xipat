import { Fragment, useState } from 'react'
import { ChevronLeft, ChevronRight, Play, ShieldAlert } from 'lucide-react'
import Modal from '@/components/Modal'
import { VIOLATION_GROUPS, violationErrorById, type Evidence, type ReportStatus, type ViolationReport } from '@/data/mock5S'
import { employeeById } from '@/data/mockEmployees'
import { useCurrentUser } from '@/store/session'
import type { PeriodType } from '@/lib/date'
import { SCORE } from '@/lib/score'

const STATUS: Record<ReportStatus, { label: string; cls: string }> = {
  pending: { label: 'Chờ HR duyệt', cls: 'bg-amber-50 text-amber-700 ring-amber-200' },
  confirmed: { label: 'Đã xác nhận', cls: 'bg-green-50 text-green-700 ring-green-200' },
  rejected: { label: 'Đã từ chối', cls: 'bg-gray-100 text-gray-600 ring-gray-200' },
  overturned: { label: 'Đã huỷ do khiếu nại', cls: 'bg-gray-100 text-gray-600 ring-gray-200' },
}

export function StatusBadge({ status }: { status: ReportStatus }) {
  const s = STATUS[status]
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${s.cls}`}>
      {s.label}
    </span>
  )
}

/** Các lỗi cụ thể kèm số điểm trừ */
export function ErrorChips({ ids, repeated = [] }: { ids: string[]; repeated?: string[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {ids.map((id) => {
        const e = violationErrorById(id)
        return (
          <span
            key={id}
            title={`${e.item.id}. ${e.item.name}`}
            className={`rounded-md px-2 py-0.5 text-xs font-medium ${
              e.item.group === 'A' ? 'bg-blue-50 text-blue-700' : 'bg-violet-50 text-violet-700'
            }`}
          >
            {e.item.id}. {e.name}{' '}
            <b className="whitespace-nowrap text-red-600">
              −{e.minus * (repeated.includes(id) ? SCORE.repeatFactor : 1)}đ{repeated.includes(id) && ` (tái phạm ×${SCORE.repeatFactor})`}
            </b>
          </span>
        )
      })}
    </div>
  )
}

const RANK_CLS: Record<number, string> = {
  1: 'bg-amber-100 text-amber-800',
  2: 'bg-gray-200 text-gray-700',
  3: 'bg-orange-100 text-orange-800',
}

export function RankBadge({ rank }: { rank: number }) {
  return (
    <span className={`grid h-7 w-7 flex-none place-items-center rounded-full text-[13px] font-semibold ${RANK_CLS[rank] ?? 'text-gray-500'}`}>
      {rank}
    </span>
  )
}

/** Tên người vi phạm + team; không rõ ai thì ghi rõ lỗi tính cho team */
export function Violator({ report: r }: { report: ViolationReport }) {
  return (
    <>
      <div className={r.violatorId ? 'font-medium' : 'italic text-gray-500'}>
        {r.violatorId ? employeeById(r.violatorId)?.name : 'Không rõ người'}
      </div>
      <div className="text-xs text-gray-500">{r.team}</div>
    </>
  )
}

/** Lưới ảnh/video thu nhỏ, bấm để xem lớn */
export function EvidenceGallery({ items, size = 72 }: { items: Evidence[]; size?: number }) {
  const [view, setView] = useState<Evidence | null>(null)
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {items.map((ev) => (
          <button
            key={ev.id}
            type="button"
            onClick={() => setView(ev)}
            className="relative overflow-hidden rounded-md border border-gray-200 bg-gray-100"
            style={{ width: size, height: size }}
            title={ev.name}
          >
            <Media ev={ev} thumb />
          </button>
        ))}
      </div>
      <Modal open={!!view} onClose={() => setView(null)} title={view?.name} width={900}>
        {view && <Media ev={view} />}
      </Modal>
    </>
  )
}

export function Media({ ev, thumb }: { ev: Evidence; thumb?: boolean }) {
  if (ev.type === 'image')
    return <img src={ev.url} alt={ev.name} className={thumb ? 'h-full w-full object-cover' : 'mx-auto max-h-[70vh]'} />
  if (!thumb) return <video src={ev.url} controls autoPlay className="mx-auto max-h-[70vh]" />
  return (
    <>
      <video src={ev.url} muted preload="metadata" className="h-full w-full object-cover" />
      <span className="absolute inset-0 grid place-items-center bg-black/25">
        <Play className="h-6 w-6 fill-white text-white" />
      </span>
    </>
  )
}

export function Card({ title, extra, children, className = '' }: {
  title?: React.ReactNode
  extra?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={`rounded-lg border border-gray-200 bg-white shadow-sm ${className}`}>
      {title && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-gray-100 px-4 py-[14px] md:px-6">
          <h3 className="text-sm font-semibold">{title}</h3>
          {extra && <div className="md:ml-auto">{extra}</div>}
        </div>
      )}
      {children}
    </section>
  )
}

export const btn = {
  primary: 'inline-flex items-center gap-2 rounded-md bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand/90 disabled:opacity-50',
  secondary: 'inline-flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 disabled:opacity-50',
  danger: 'inline-flex items-center gap-2 rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50',
}

const PERIOD_LABEL: Record<PeriodType, string> = { week: 'Tuần', month: 'Tháng', quarter: 'Quý', year: 'Năm' }

/** Chọn loại kỳ + lùi/tiến kỳ. offset 0 = kỳ hiện tại, không cho đi tới tương lai. */
export function PeriodPicker({ types, type, offset, label, onChange, className = '' }: {
  types: PeriodType[]
  type: PeriodType
  offset: number
  label: string
  onChange: (type: PeriodType, offset: number) => void
  className?: string
}) {
  return (
    <div className={`flex flex-wrap items-center gap-2 md:gap-3 ${className}`}>
      <div className="flex rounded-md border border-gray-200 bg-white p-0.5">
        {types.map((t) => (
          <button
            key={t}
            onClick={() => onChange(t, 0)}
            className={`rounded px-3 py-1.5 text-sm font-medium ${
              type === t ? 'bg-brand text-white' : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            {PERIOD_LABEL[t]}
          </button>
        ))}
      </div>
      <div className="flex items-center rounded-md border border-gray-200 bg-white">
        <button className="p-2 text-gray-600 hover:bg-gray-100" onClick={() => onChange(type, offset - 1)} aria-label="Kỳ trước">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="min-w-[150px] md:min-w-[170px] text-center text-sm font-medium">{label}</span>
        <button
          className="p-2 text-gray-600 hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent"
          onClick={() => onChange(type, offset + 1)}
          disabled={offset >= 0}
          aria-label="Kỳ sau"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

/** Chặn trang chỉ dành cho HR (menu đã ẩn, đây là lớp chặn thứ hai khi vào thẳng URL) */
export function HrOnly({ children }: { children: React.ReactNode }) {
  const me = useCurrentUser()
  if (me.role === 'hr') return <>{children}</>
  return (
    <div className="mt-20 flex flex-col items-center gap-3 text-gray-500">
      <ShieldAlert className="h-10 w-10" />
      Chỉ HR mới có quyền xem trang này.
    </div>
  )
}

/** Bảng tiêu chí chấm điểm: hạng mục, tiêu chuẩn, điểm trừ team vi phạm, điểm cộng team phát hiện */
export function CriteriaTable() {
  return (
    <Card title="Bảng tiêu chí chấm điểm" className="mt-6">
      <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-left">
        <thead className="bg-gray-50 text-xs uppercase text-gray-500">
          <tr>
            <th className="w-[20%] px-6 py-3 font-semibold">Hạng mục</th>
            <th className="px-3 py-3 font-semibold">Tiêu chuẩn</th>
            <th className="w-[26%] px-3 py-3 font-semibold">Lỗi</th>
            <th className="whitespace-nowrap px-3 py-3 text-right font-semibold">Team vi phạm</th>
            <th className="whitespace-nowrap px-6 py-3 text-right font-semibold">Team phát hiện</th>
          </tr>
        </thead>
        <tbody>
          {VIOLATION_GROUPS.map((g) => (
            <Fragment key={g.key}>
              <tr className="border-t border-gray-100 bg-gray-50/60">
                <td colSpan={5} className="px-6 py-2 text-xs font-semibold uppercase text-gray-500">{g.title}</td>
              </tr>
              {g.items.map((it) =>
                it.errors.map((e, i) => (
                  <tr key={e.id} className={`align-top ${i === 0 ? 'border-t border-gray-100' : ''}`}>
                    {i === 0 && (
                      <>
                        <td rowSpan={it.errors.length} className="px-6 py-3 font-medium">{it.id}. {it.name}</td>
                        <td rowSpan={it.errors.length} className="px-3 py-3 text-[13px] text-gray-600">
                          <ul className="list-disc space-y-1 pl-4">
                            {it.standards.map((s) => (
                              <li key={s}>{s}</li>
                            ))}
                          </ul>
                        </td>
                      </>
                    )}
                    <td className="px-3 py-3">{e.name}</td>
                    <td className="px-3 py-3 text-right font-semibold text-red-600">−{e.minus}</td>
                    <td className="px-6 py-3 text-right font-semibold text-green-700">+{e.plus}</td>
                  </tr>
                )),
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
      </div>
    </Card>
  )
}
