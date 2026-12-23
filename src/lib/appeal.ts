import type { ViolationReport } from '@/data/mock5S'
import type { Employee } from '@/data/mockEmployees'

/** Thời hạn khiếu nại, tính từ lúc HR xác nhận lỗi (cũng là lúc người vi phạm nhận thông báo) */
export const APPEAL_HOURS = 24
/** HR trả lời khiếu nại trong vòng … giờ (cam kết, hiển thị ở màn Thể lệ) */
export const APPEAL_REPLY_HOURS = 24

export const appealDeadline = (r: ViolationReport) => new Date(new Date(r.reviewedAt!).getTime() + APPEAL_HOURS * 3600_000)

/** Lỗi này có thuộc về user không: đích danh, hoặc lỗi không rõ người của team user */
export const isMine = (r: ViolationReport, user: Employee) =>
  r.violatorId ? r.violatorId === user.id : r.team === user.team

/** Mỗi lỗi chỉ khiếu nại 1 lần. Lỗi chung của team: thành viên nào trong team cũng khiếu nại được. */
export const canAppeal = (r: ViolationReport, user: Employee, now = new Date()) =>
  r.status === 'confirmed' && !r.appeal && isMine(r, user) && now < appealDeadline(r)

export function timeLeft(deadline: Date, now = new Date()) {
  const min = Math.max(0, Math.ceil((deadline.getTime() - now.getTime()) / 60_000))
  return min >= 60 ? `${Math.floor(min / 60)} giờ ${min % 60} phút` : `${min} phút`
}
