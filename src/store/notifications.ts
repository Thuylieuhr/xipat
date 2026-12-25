import { createStore } from './createStore'
import { seedReports, violationErrorById, type ViolationReport } from '@/data/mock5S'
import { employees } from '@/data/mockEmployees'
import { appealDeadline, fmtDeadline, isMine } from '@/lib/appeal'
import { countedErrors, reportImpact, SCORE } from '@/lib/score'

export type Notification = {
  id: string
  userId: string
  reportId: string
  title: string
  body: string
  createdAt: string
  read: boolean
}

const errorNames = (ids: string[]) => ids.map((id) => violationErrorById(id).name).join('; ')

/** Gửi tới người vi phạm; lỗi không rõ người thì gửi cả team. Không bao giờ nhắc tới người báo. */
function build(r: ViolationReport, title: string, body: string, createdAt: string, read = false): Notification[] {
  return employees
    .filter((e) => isMine(r, e))
    .map((e) => ({ id: crypto.randomUUID(), userId: e.id, reportId: r.id, title, body, createdAt, read }))
}

/** reports: toàn bộ báo cáo, để tính tái phạm và bỏ lỗi trùng */
function violationNotice(r: ViolationReport, reports: ViolationReport[], read = false) {
  const { minus, repeated } = reportImpact(r, reports)
  const repeat = repeated.length ? ` Tái phạm trong quý (${errorNames(repeated)}) nên bị trừ ×${SCORE.repeatFactor}.` : ''
  return build(
    r,
    r.violatorId ? 'Bạn bị ghi nhận lỗi 5S' : `${r.team} bị ghi nhận lỗi 5S`,
    `${errorNames(countedErrors(r, reports))}. Team bị trừ ${minus} điểm.${repeat} Hạn khiếu nại: ${fmtDeadline(appealDeadline(r))}.`,
    r.reviewedAt!,
    read,
  )
}

// Dữ liệu mẫu: lỗi xác nhận trong 30 ngày gần đây, quá hạn khiếu nại coi như đã đọc
const age = (r: ViolationReport) => Date.now() - new Date(r.reviewedAt!).getTime()
const store = createStore<Notification[]>(
  seedReports
    .filter((r) => r.status === 'confirmed' && age(r) < 30 * 86_400_000 && countedErrors(r, seedReports).length > 0)
    .flatMap((r) => violationNotice(r, seedReports, new Date() > appealDeadline(r))),
)

const push = (ns: Notification[]) => store.setState((all) => [...ns, ...all])

export const notifyViolation = (r: ViolationReport, reports: ViolationReport[]) => push(violationNotice(r, reports))

export function notifyAppealResult(r: ViolationReport) {
  const a = r.appeal!
  const ok = a.status === 'accepted'
  push(
    build(
      r,
      ok ? 'Khiếu nại được chấp nhận' : 'Khiếu nại không được chấp nhận',
      `${errorNames(a.errorIds ?? r.errorIds)}. ${ok ? 'Lỗi đã được huỷ, team được hoàn điểm.' : 'Lỗi được giữ nguyên.'} Phản hồi của HR: ${a.response}`,
      a.resolvedAt!,
    ),
  )
}

export const useNotifications = (userId: string) =>
  store
    .useState()
    .filter((n) => n.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))

export const markRead = (id: string) => store.setState((ns) => ns.map((n) => (n.id === id ? { ...n, read: true } : n)))

export const markAllRead = (userId: string) =>
  store.setState((ns) => ns.map((n) => (n.userId === userId ? { ...n, read: true } : n)))
