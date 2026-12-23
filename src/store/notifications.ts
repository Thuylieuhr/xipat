import { createStore } from './createStore'
import { seedReports, violationErrorById, type ViolationReport } from '@/data/mock5S'
import { employees } from '@/data/mockEmployees'
import { APPEAL_HOURS, isMine } from '@/lib/appeal'
import { repeatedErrors, reportMinusFor, SCORE } from '@/lib/score'

export type Notification = {
  id: string
  userId: string
  reportId: string
  title: string
  body: string
  createdAt: string
  read: boolean
}

const errorNames = (r: ViolationReport) => r.errorIds.map((id) => violationErrorById(id).name).join('; ')

/** Gửi tới người vi phạm; lỗi không rõ người thì gửi cả team. Không bao giờ nhắc tới người báo. */
function build(r: ViolationReport, title: string, body: string, createdAt: string, read = false): Notification[] {
  return employees
    .filter((e) => isMine(r, e))
    .map((e) => ({ id: crypto.randomUUID(), userId: e.id, reportId: r.id, title, body, createdAt, read }))
}

/** reports: toàn bộ báo cáo, để tính hệ số tái phạm */
function violationNotice(r: ViolationReport, reports: ViolationReport[], read = false) {
  const repeated = repeatedErrors(r, reports).map((id) => violationErrorById(id).name)
  const repeat = repeated.length ? ` Tái phạm trong quý (${repeated.join('; ')}) nên bị trừ ×${SCORE.repeatFactor}.` : ''
  return build(
    r,
    r.violatorId ? 'Bạn bị ghi nhận lỗi 5S' : `${r.team} bị ghi nhận lỗi 5S`,
    `${errorNames(r)}. Team bị trừ ${reportMinusFor(r, reports)} điểm.${repeat} Bạn có ${APPEAL_HOURS} giờ để khiếu nại.`,
    r.reviewedAt!,
    read,
  )
}

// Dữ liệu mẫu: lỗi xác nhận trong 30 ngày gần đây, quá hạn khiếu nại coi như đã đọc
const age = (r: ViolationReport) => Date.now() - new Date(r.reviewedAt!).getTime()
const store = createStore<Notification[]>(
  seedReports
    .filter((r) => r.status === 'confirmed' && age(r) < 30 * 86_400_000)
    .flatMap((r) => violationNotice(r, seedReports, age(r) > APPEAL_HOURS * 3600_000)),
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
      `${errorNames(r)}. ${ok ? 'Lỗi đã được huỷ, team được hoàn điểm.' : 'Lỗi được giữ nguyên.'} Phản hồi của HR: ${a.response}`,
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
