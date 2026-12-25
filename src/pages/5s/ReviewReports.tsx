import { useState } from 'react'
import { Check, Search, ShieldAlert, X } from 'lucide-react'
import Modal from '@/components/Modal'
import { employeeById } from '@/data/mockEmployees'
import type { Appeal, ReportStatus, ViolationReport } from '@/data/mock5S'
import { confirmReport, rejectReport, resolveAppeal, useReports } from '@/store/fiveS'
import { useCurrentUser } from '@/store/session'
import { fmtDeadline, replyDeadline } from '@/lib/appeal'
import { fmtDateTime } from '@/lib/date'
import { duplicatesOf, previewImpact, reportImpact, SCORE } from '@/lib/score'
import { btn, Card, ErrorChips, EvidenceGallery, StatusBadge, Violator } from './components'

type Tab = Exclude<ReportStatus, 'overturned'> | 'appeal' | 'all'
const TABS: { key: Tab; label: string }[] = [
  { key: 'pending', label: 'Chờ duyệt' },
  { key: 'appeal', label: 'Khiếu nại' },
  { key: 'confirmed', label: 'Đã xác nhận' },
  { key: 'rejected', label: 'Đã từ chối' },
  { key: 'all', label: 'Tất cả' },
]
const inTab = (r: ViolationReport, t: Tab) => t === 'all' || (t === 'appeal' ? !!r.appeal : r.status === t)
const needsAction = (r: ViolationReport) => r.status === 'pending' || r.appeal?.status === 'pending'

const APPEAL_LABEL: Record<Appeal['status'], string> = {
  pending: 'Khiếu nại chờ xử lý',
  accepted: 'Khiếu nại được chấp nhận',
  rejected: 'Khiếu nại bị bác',
}
const overdue = (r: ViolationReport) => r.appeal?.status === 'pending' && new Date() > replyDeadline(r)

export default function ReviewReports() {
  const me = useCurrentUser()
  const reports = useReports()
  const [tab, setTab] = useState<Tab>('pending')
  const [q, setQ] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)

  if (me.role !== 'hr')
    return (
      <div className="mt-20 flex flex-col items-center gap-3 text-gray-500">
        <ShieldAlert className="h-10 w-10" />
        Chỉ HR mới có quyền duyệt báo lỗi 5S.
      </div>
    )

  const name = (id: string) => employeeById(id)?.name ?? id
  const kw = q.trim().toLowerCase()
  const rows = reports
    .filter((r) => inTab(r, tab))
    .filter((r) => !kw || [r.violatorId ? name(r.violatorId) : '', name(r.reporterId), r.team].some((s) => s.toLowerCase().includes(kw)))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const count = (t: Tab) => reports.filter((r) => inTab(r, t)).length
  const opened = reports.find((r) => r.id === openId)

  return (
    <div>
      <h1 className="mb-6 mt-1.5 text-xl font-bold">Duyệt báo lỗi 5S</h1>

      <Card>
        <div className="flex flex-wrap items-center gap-x-4 border-b border-gray-100 px-4 md:px-6">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`-mb-px border-b-2 py-3.5 text-sm font-medium ${
                tab === t.key ? 'border-brand text-brand' : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              {t.label}
              <span className="ml-1.5 rounded-full bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600">{count(t.key)}</span>
            </button>
          ))}
          <div className="relative w-full py-2 md:ml-auto md:w-auto">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm người báo, người vi phạm, team…"
              className="w-full rounded-md md:w-72 border border-gray-300 py-1.5 pl-8 pr-3 outline-none focus:border-brand"
            />
          </div>
        </div>

        {rows.length === 0 ? (
          <p className="px-6 py-12 text-center text-gray-500">Không có báo cáo nào.</p>
        ) : (
          <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-6 py-3 font-semibold">Thời gian vi phạm</th>
                <th className="px-3 py-3 font-semibold">Người vi phạm</th>
                <th className="px-3 py-3 font-semibold">Người báo</th>
                <th className="px-3 py-3 font-semibold">Lỗi</th>
                <th className="px-3 py-3 font-semibold">Bằng chứng</th>
                <th className="px-3 py-3 font-semibold">Trạng thái</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((r) => (
                <tr key={r.id} className="align-top hover:bg-gray-50/60">
                  <td className="whitespace-nowrap px-6 py-3 text-gray-600">
                    {fmtDateTime(r.occurredAt)}
                    {r.occurredAt !== r.createdAt && <div className="text-xs text-gray-400">Gửi {fmtDateTime(r.createdAt)}</div>}
                  </td>
                  <td className="px-3 py-3">
                    <Violator report={r} />
                  </td>
                  <td className="px-3 py-3 text-gray-700">{name(r.reporterId)}</td>
                  <td className="max-w-[340px] px-3 py-3">
                    <ErrorChips ids={r.errorIds} />
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-gray-600">{r.evidence.length} tệp</td>
                  <td className="px-3 py-3">
                    <StatusBadge status={r.status} />
                    {r.appeal && (
                      <div className={`mt-1 text-xs ${r.appeal.status === 'pending' ? 'font-medium text-amber-700' : 'text-gray-500'}`}>
                        {APPEAL_LABEL[r.appeal.status]}
                        {r.appeal.status === 'pending' && (
                          <div className={overdue(r) ? 'text-red-600' : ''}>
                            {overdue(r) ? 'Quá hạn trả lời' : 'Hạn trả lời'}: {fmtDeadline(replyDeadline(r))}
                          </div>
                        )}
                      </div>
                    )}
                    {r.status !== 'rejected' && r.status !== 'overturned' && duplicatesOf(r, reports).length > 0 && (
                      <div className="mt-1 text-xs font-medium text-amber-700">Báo trùng</div>
                    )}
                  </td>
                  <td className="px-6 py-3 text-right">
                    <button
                      className={needsAction(r) ? btn.primary + ' whitespace-nowrap !py-1.5' : btn.secondary + ' !py-1.5'}
                      onClick={() => setOpenId(r.id)}
                    >
                      {needsAction(r) ? 'Kiểm tra' : 'Xem'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}
      </Card>

      {opened && <ReviewModal report={opened} hrId={me.id} onClose={() => setOpenId(null)} />}
    </div>
  )
}

function ReviewModal({ report: r, hrId, onClose }: { report: ViolationReport; hrId: string; onClose: () => void }) {
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')
  const name = (id: string) => employeeById(id)?.name ?? id
  const self = r.violatorId === hrId
  const pending = r.status === 'pending' && !self
  const appealPending = r.appeal?.status === 'pending' && !self && r.appeal.byId !== hrId
  const reporterTeam = employeeById(r.reporterId)?.team ?? ''
  const reports = useReports()
  // Đang chờ duyệt: xem trước điểm nếu xác nhận ngay
  const { repeated, minus, plus } = r.status === 'pending' ? previewImpact(r, reports) : reportImpact(r, reports)
  const duplicates = r.status === 'pending' || r.status === 'confirmed' ? duplicatesOf(r, reports) : []

  const answerAppeal = (accept: boolean) => {
    resolveAppeal(r.id, hrId, accept, reason.trim())
    onClose()
  }

  const footer = appealPending ? (
    <>
      <button className={btn.secondary} disabled={!reason.trim()} onClick={() => answerAppeal(false)}>
        <X className="h-4 w-4" /> Giữ nguyên lỗi
      </button>
      <button className={btn.primary} disabled={!reason.trim()} onClick={() => answerAppeal(true)}>
        <Check className="h-4 w-4" /> Chấp nhận, huỷ lỗi
      </button>
    </>
  ) : !pending ? (
    <button className={btn.secondary} onClick={onClose}>Đóng</button>
  ) : rejecting ? (
    <>
      <button className={btn.secondary} onClick={() => setRejecting(false)}>Huỷ</button>
      <button
        className={btn.danger}
        disabled={!reason.trim()}
        onClick={() => {
          rejectReport(r.id, hrId, reason.trim())
          onClose()
        }}
      >
        <X className="h-4 w-4" /> Xác nhận từ chối
      </button>
    </>
  ) : (
    <>
      <button className={btn.secondary} onClick={() => setRejecting(true)}>
        <X className="h-4 w-4" /> Từ chối
      </button>
      <button
        className={btn.primary}
        onClick={() => {
          confirmReport(r.id, hrId)
          onClose()
        }}
      >
        <Check className="h-4 w-4" /> Xác nhận lỗi
      </button>
    </>
  )

  return (
    <Modal open onClose={onClose} title="Chi tiết báo lỗi 5S" footer={footer}>
      <dl className="grid grid-cols-[96px_1fr] gap-x-3 md:grid-cols-[140px_1fr] md:gap-x-4 gap-y-3 text-sm">
        <dt className="text-gray-500">Người vi phạm</dt>
        <dd className="font-medium">
          <Violator report={r} />
        </dd>
        <dt className="text-gray-500">Người báo</dt>
        <dd>{name(r.reporterId)}</dd>
        <dt className="text-gray-500">Thời gian vi phạm</dt>
        <dd>{fmtDateTime(r.occurredAt)}</dd>
        <dt className="text-gray-500">Thời gian gửi</dt>
        <dd>{fmtDateTime(r.createdAt)}</dd>
        <dt className="text-gray-500">Trạng thái</dt>
        <dd>
          <StatusBadge status={r.status} />
          {r.reviewedBy && (
            <span className="ml-2 text-xs text-gray-500">
              bởi {name(r.reviewedBy)} lúc {fmtDateTime(r.reviewedAt!)}
            </span>
          )}
        </dd>
        {r.rejectReason && (
          <>
            <dt className="text-gray-500">Lý do từ chối</dt>
            <dd>{r.rejectReason}</dd>
          </>
        )}
        <dt className="text-gray-500">Lỗi</dt>
        <dd>
          <ErrorChips ids={r.errorIds} repeated={repeated} />
        </dd>
        <dt className="text-gray-500">Điểm</dt>
        <dd>
          {r.team} <b className={minus ? 'text-red-600' : 'text-gray-500'}>{minus ? `−${minus}` : 'không bị trừ'}</b>
          {repeated.length > 0 && (
            <span className="text-xs text-red-600"> (có lỗi tái phạm trong quý, trừ ×{SCORE.repeatFactor})</span>
          )}
          {plus > 0 && (
            <>
              {' '}· {reporterTeam} <b className="text-green-700">+{plus}</b>
            </>
          )}
          {r.status !== 'confirmed' && <span className="text-gray-500"> {r.status === 'pending' ? '(khi xác nhận)' : '(không tính)'}</span>}
        </dd>
        {r.note && (
          <>
            <dt className="text-gray-500">Mô tả</dt>
            <dd className="whitespace-pre-line">{r.note}</dd>
          </>
        )}
        <dt className="text-gray-500">Bằng chứng</dt>
        <dd>
          <EvidenceGallery items={r.evidence} size={110} />
        </dd>
      </dl>

      {duplicates.length > 0 && (
        <div className="mt-5 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm">
          <div className="font-semibold text-amber-800">Trùng báo cáo khác trong cùng ngày: điểm chỉ tính 1 lần, cộng cho team báo trước</div>
          <ul className="mt-2 space-y-2">
            {duplicates.map((d) => (
              <li key={d.report.id}>
                <div className="mb-1 text-[13px] text-gray-700">
                  {name(d.report.reporterId)} ({employeeById(d.report.reporterId)?.team}) gửi lúc {fmtDateTime(d.report.createdAt)}{' '}
                  <StatusBadge status={d.report.status} />
                </div>
                <ErrorChips ids={d.errorIds} />
              </li>
            ))}
          </ul>
        </div>
      )}

      {r.appeal && (
        <div className="mt-5 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm">
          <div className="font-semibold text-amber-800">{APPEAL_LABEL[r.appeal.status]}</div>
          <div className="mt-0.5 text-xs text-gray-500">
            {name(r.appeal.byId)} gửi lúc {fmtDateTime(r.appeal.createdAt)}
            {r.appeal.status === 'pending' && (
              <span className={overdue(r) ? 'font-medium text-red-600' : ''}>
                {' '}· {overdue(r) ? 'Quá hạn trả lời' : 'Hạn trả lời'}: {fmtDeadline(replyDeadline(r))}
              </span>
            )}
          </div>
          <p className="mt-2 whitespace-pre-line">{r.appeal.reason}</p>
          {r.appeal.response && (
            <p className="mt-2 border-t border-amber-200 pt-2 text-gray-700">
              <b>{name(r.appeal.resolvedBy!)} phản hồi:</b> {r.appeal.response}
            </p>
          )}
        </div>
      )}

      {self && needsAction(r) && (
        <p className="mt-5 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Bạn là người vi phạm trong báo cáo này nên không thể tự duyệt. Vui lòng để HR khác xử lý.
        </p>
      )}

      {(rejecting || appealPending) && (
        <div className="mt-5">
          <div className="mb-1.5 text-sm font-semibold">
            {appealPending ? 'Phản hồi khiếu nại' : 'Lý do từ chối'} <span className="text-red-600">*</span>
          </div>
          <textarea
            autoFocus
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={appealPending ? 'Người khiếu nại sẽ nhận được phản hồi này' : 'Ví dụ: Ảnh không xác định được người vi phạm'}
            className="w-full rounded-md border border-gray-300 px-3 py-2 outline-none focus:border-brand focus:ring-1 focus:ring-brand"
          />
        </div>
      )}
    </Modal>
  )
}
