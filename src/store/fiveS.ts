import { createStore } from './createStore'
import { seedReports, type Evidence, type ViolationReport } from '@/data/mock5S'
import { employeeById } from '@/data/mockEmployees'
import { canAppeal } from '@/lib/appeal'
import { countedErrors } from '@/lib/score'
import { notifyAppealResult, notifyViolation } from './notifications'

// Giả lập API 5S. Dữ liệu chỉ nằm trong bộ nhớ: tải lại trang sẽ về dữ liệu mẫu.
const store = createStore<ViolationReport[]>(seedReports)

export const useReports = store.useState

/** Biết người vi phạm thì truyền violatorId; không rõ ai thì truyền team */
export type ReportTarget = { violatorId: string } | { team: string }

export function submitReport({ target, occurredAt, ...input }: {
  reporterId: string
  target: ReportTarget
  errorIds: string[]
  evidence: Evidence[]
  note?: string
  occurredAt?: string // ISO; bỏ trống hoặc ở tương lai = lúc gửi
}) {
  const createdAt = now()
  const report: ViolationReport = {
    ...input,
    ...('violatorId' in target
      ? { violatorId: target.violatorId, team: employeeById(target.violatorId)!.team }
      : { team: target.team }),
    id: crypto.randomUUID(),
    createdAt,
    occurredAt: occurredAt && occurredAt < createdAt ? occurredAt : createdAt,
    status: 'pending',
  }
  store.setState((rs) => [report, ...rs])
}

/** Cập nhật 1 báo cáo nếu thoả điều kiện; trả về bản mới, hoặc undefined nếu không đổi */
function update(id: string, when: (r: ViolationReport) => boolean, patch: (r: ViolationReport) => Partial<ViolationReport>) {
  const old = store.getState().find((r) => r.id === id)
  if (!old || !when(old)) return undefined
  const next = { ...old, ...patch(old) }
  store.setState((rs) => rs.map((r) => (r.id === id ? next : r)))
  return next
}

const isPending = (r: ViolationReport) => r.status === 'pending'
const now = () => new Date().toISOString()

export function confirmReport(id: string, hrId: string) {
  const r = update(id, isPending, () => ({ status: 'confirmed', reviewedBy: hrId, reviewedAt: now() }))
  // Báo trùng hoàn toàn thì người vi phạm đã được thông báo từ báo cáo trước
  if (r && countedErrors(r, store.getState()).length) notifyViolation(r, store.getState())
}

export function rejectReport(id: string, hrId: string, reason: string) {
  update(id, isPending, () => ({ status: 'rejected', rejectReason: reason, reviewedBy: hrId, reviewedAt: now() }))
}

/** Trả về false nếu đã quá hạn hoặc không có quyền khiếu nại */
export function submitAppeal(id: string, userId: string, reason: string) {
  const user = employeeById(userId)!
  return !!update(id, (r) => canAppeal(r, user), (r) => ({
    appeal: { byId: userId, reason, createdAt: now(), status: 'pending', errorIds: countedErrors(r, store.getState()) },
  }))
}

/** Chấp nhận khiếu nại = huỷ lỗi, điểm của cả hai team tự tính lại */
export function resolveAppeal(id: string, hrId: string, accept: boolean, response: string) {
  const r = update(id, (x) => x.appeal?.status === 'pending', (x) => ({
    status: accept ? 'overturned' : x.status,
    appeal: { ...x.appeal!, status: accept ? 'accepted' : 'rejected', resolvedBy: hrId, resolvedAt: now(), response },
  }))
  if (r) notifyAppealResult(r)
}
