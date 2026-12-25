import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Clock, MessageSquareWarning, Send, TriangleAlert, User, Users } from 'lucide-react'
import Modal from '@/components/Modal'
import StatCard from '@/components/StatCard'
import { VIOLATION_GROUPS, violationErrorById, type ViolationReport } from '@/data/mock5S'
import { submitAppeal, useReports } from '@/store/fiveS'
import { useCurrentUser } from '@/store/session'
import { APPEAL_TERM, appealDeadline, canAppeal, fmtDeadline, isMine, replyDeadline } from '@/lib/appeal'
import { fmtDateTime, getPeriod, inPeriod, type PeriodType } from '@/lib/date'
import { countedErrors, reportImpact, SCORE } from '@/lib/score'
import { btn, Card, ErrorChips, EvidenceGallery, PeriodPicker, StatusBadge } from './components'

// Đổi người dùng, hoặc mở từ thông báo khác → dựng lại trang để nhảy đúng kỳ của lỗi đó
export default function MyViolationsPage() {
  const me = useCurrentUser()
  const focusId = useSearchParams()[0].get('report')
  return <MyViolations key={`${me.id}-${focusId}`} focusId={focusId} />
}

function MyViolations({ focusId }: { focusId: string | null }) {
  const me = useCurrentUser()
  const reports = useReports()
  const [type, setType] = useState<PeriodType>('month')
  const [offset, setOffset] = useState(() => {
    const r = reports.find((x) => x.id === focusId)
    if (!r) return 0
    const [d, now] = [new Date(r.occurredAt), new Date()]
    return (d.getFullYear() - now.getFullYear()) * 12 + d.getMonth() - now.getMonth()
  })
  const [appealId, setAppealId] = useState<string | null>(null)
  const period = getPeriod(type, offset)

  // Vẽ lại mỗi phút để ẩn nút khiếu nại khi hết hạn
  const [, tick] = useState(0)
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 60_000)
    return () => clearInterval(t)
  }, [])

  // Lỗi đã huỷ do khiếu nại vẫn hiện trong danh sách nhưng không được đếm. Báo cáo trùng hoàn toàn thì bỏ qua.
  const visible = reports
    .filter((r) => isMine(r, me) && (r.status === 'overturned' || countedErrors(r, reports).length > 0) && inPeriod(r.occurredAt, period))
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
  const personal = visible.filter((r) => r.violatorId)
  const ofTeam = visible.filter((r) => !r.violatorId)

  // Chỉ lỗi đích danh, đã được HR xác nhận mới tính cho cá nhân
  const countByItem = new Map<number, number>()
  const groupCount = { A: 0, B: 0 }
  personal
    .filter((r) => r.status === 'confirmed')
    .forEach((r) =>
      countedErrors(r, reports).forEach((id) => {
        const { item } = violationErrorById(id)
        countByItem.set(item.id, (countByItem.get(item.id) ?? 0) + 1)
        groupCount[item.group]++
      }),
    )
  const maxCount = Math.max(1, ...countByItem.values())
  const appealing = reports.find((r) => r.id === appealId)

  const list = (rows: ViolationReport[]) => (
    <ul className="divide-y divide-gray-100">
      {rows.map((r) => (
        <ViolationRow key={r.id} report={r} focused={r.id === focusId} onAppeal={() => setAppealId(r.id)} />
      ))}
    </ul>
  )

  return (
    <div>
      <div className="mb-6 mt-1.5 flex flex-wrap items-center gap-4">
        <h1 className="text-xl font-bold">Lỗi 5S của tôi</h1>

        <PeriodPicker
          className="md:ml-auto"
          types={['week', 'month', 'year']}
          type={type}
          offset={offset}
          label={period.label}
          onChange={(t, o) => {
            setType(t)
            setOffset(o)
          }}
        />
      </div>

      <section className="grid grid-cols-3 gap-2 md:gap-4">
        <StatCard label="Tổng số lỗi" value={groupCount.A + groupCount.B} icon={TriangleAlert} iconClass="text-red-600" />
        <StatCard label="Khu vực cá nhân" value={groupCount.A} icon={User} iconClass="text-blue-600" />
        <StatCard label="Khu vực chung" value={groupCount.B} icon={Users} iconClass="text-violet-600" />
      </section>

      <div className="mt-4 grid grid-cols-1 gap-4 md:mt-6 md:gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <Card title="Chi tiết lỗi">
            {personal.length === 0 ? (
              <p className="px-6 py-12 text-center text-gray-500">Bạn không có lỗi nào trong kỳ này 🎉</p>
            ) : (
              list(personal)
            )}
          </Card>

          {ofTeam.length > 0 && (
            <Card
              title={`Lỗi chung của ${me.team}`}
              extra={<span className="text-xs text-gray-500">Không rõ người vi phạm, không tính vào lỗi cá nhân</span>}
            >
              {list(ofTeam)}
            </Card>
          )}
        </div>

        <Card title="Theo hạng mục" className="self-start">
          <div className="space-y-4 px-6 py-4">
            {VIOLATION_GROUPS.map((g) => (
              <div key={g.key}>
                <div className="mb-2 text-xs font-semibold uppercase text-gray-500">{g.title}</div>
                <ul className="space-y-2">
                  {g.items.map((it) => {
                    const c = countByItem.get(it.id) ?? 0
                    return (
                      <li key={it.id} className="text-[13px]">
                        <div className="flex justify-between gap-2">
                          <span className={c ? 'text-gray-900' : 'text-gray-400'}>
                            {it.id}. {it.name}
                          </span>
                          <span className={c ? 'font-semibold text-red-600' : 'text-gray-400'}>{c}</span>
                        </div>
                        <div className="mt-1 h-1.5 rounded-full bg-gray-100">
                          <div
                            className={`h-full rounded-full ${g.key === 'A' ? 'bg-blue-500' : 'bg-violet-500'}`}
                            style={{ width: `${(c / maxCount) * 100}%` }}
                          />
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {appealing && <AppealModal report={appealing} userId={me.id} onClose={() => setAppealId(null)} />}
    </div>
  )
}

function ViolationRow({ report: r, focused, onAppeal }: { report: ViolationReport; focused: boolean; onAppeal: () => void }) {
  const me = useCurrentUser()
  const reports = useReports()
  const { repeated, minus } = reportImpact(r, reports)
  const errorIds = r.status === 'confirmed' ? countedErrors(r, reports) : (r.appeal?.errorIds ?? r.errorIds)
  const ref = useRef<HTMLLIElement>(null)
  useEffect(() => {
    if (focused) ref.current?.scrollIntoView({ block: 'center' })
  }, [focused])

  return (
    <li ref={ref} className={`flex flex-col gap-3 px-4 py-4 md:flex-row md:gap-6 md:px-6 ${focused ? 'bg-amber-50/70' : ''}`}>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="text-xs text-gray-500">
          Vi phạm lúc {fmtDateTime(r.occurredAt)}
          {r.reviewedAt && <> · HR xác nhận {fmtDateTime(r.reviewedAt)}</>}
        </div>
        <ErrorChips ids={errorIds} repeated={repeated} />
        {repeated.length > 0 && (
          <p className="text-[13px] font-medium text-red-600">
            Bạn lặp lại lỗi đã mắc trong quý nên lỗi đó bị trừ ×{SCORE.repeatFactor} (team bị trừ tổng {minus} điểm)
          </p>
        )}
        {r.note && <p className="text-sm text-gray-700">{r.note}</p>}

        {canAppeal(r, me) && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-1">
            <button className={btn.secondary + ' !px-3 !py-1.5 !text-[13px]'} onClick={onAppeal}>
              <MessageSquareWarning className="h-4 w-4" /> Khiếu nại
            </button>
            <span className="flex items-center gap-1 text-xs text-amber-700">
              <Clock className="h-3.5 w-3.5" /> Hạn khiếu nại: {fmtDeadline(appealDeadline(r))}
            </span>
          </div>
        )}
        {r.appeal && (
          <div className="rounded-md bg-gray-50 px-3 py-2 text-[13px] text-gray-700">
            <div>
              <b>Khiếu nại:</b> {r.appeal.reason}
            </div>
            <div className="mt-1">
              {r.appeal.status === 'pending' ? (
                <span className="text-amber-700">HR trả lời chậm nhất {fmtDeadline(replyDeadline(r))}. Điểm vẫn bị trừ cho tới khi khiếu nại được chấp nhận.</span>
              ) : (
                <>
                  <b className={r.appeal.status === 'accepted' ? 'text-green-700' : 'text-red-600'}>
                    {r.appeal.status === 'accepted' ? 'Được chấp nhận' : 'Không được chấp nhận'}:
                  </b>{' '}
                  {r.appeal.response}
                </>
              )}
            </div>
          </div>
        )}
        {r.status === 'overturned' && <StatusBadge status={r.status} />}
      </div>
      <EvidenceGallery items={r.evidence} size={64} />
    </li>
  )
}

function AppealModal({ report: r, userId, onClose }: { report: ViolationReport; userId: string; onClose: () => void }) {
  const [reason, setReason] = useState('')
  const [expired, setExpired] = useState(false)
  const reports = useReports()

  return (
    <Modal
      open
      onClose={onClose}
      title="Khiếu nại lỗi 5S"
      width={560}
      footer={
        <>
          <button className={btn.secondary} onClick={onClose}>Huỷ</button>
          <button
            className={btn.primary}
            disabled={!reason.trim() || expired}
            onClick={() => (submitAppeal(r.id, userId, reason.trim()) ? onClose() : setExpired(true))}
          >
            <Send className="h-4 w-4" /> Gửi khiếu nại
          </button>
        </>
      }
    >
      <ErrorChips ids={countedErrors(r, reports)} />
      <p className="mt-3 text-[13px] text-gray-600">
        Hạn khiếu nại: {fmtDeadline(appealDeadline(r))} ({APPEAL_TERM} từ lúc HR xác nhận). Mỗi lỗi chỉ được khiếu nại 1 lần.
      </p>
      <label className="mt-4 block">
        <span className="mb-1.5 block text-sm font-semibold">
          Lý do khiếu nại <span className="text-red-600">*</span>
        </span>
        <textarea
          autoFocus
          rows={4}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Giải thích vì sao lỗi này chưa đúng"
          className="w-full rounded-md border border-gray-300 px-3 py-2 outline-none focus:border-brand focus:ring-1 focus:ring-brand"
        />
      </label>
      {expired && <p className="mt-1.5 text-xs text-red-600">Không gửi được: lỗi này đã quá hạn hoặc đã được khiếu nại.</p>}
    </Modal>
  )
}
