import type { ViolationReport } from '@/data/mock5S'
import type { Employee } from '@/data/mockEmployees'
import { dayKey, fmtDate } from './date'

// ===== Hạn khiếu nại — chỉnh ở đây, màn Thể lệ, thông báo và Lỗi của tôi tự cập nhật theo =====
/** Thời hạn gửi khiếu nại (từ lúc HR xác nhận lỗi) và thời hạn HR trả lời (từ lúc nhận khiếu nại) */
export const APPEAL_TERM = '1 ngày làm việc'
/** Ngày nghỉ lễ rơi vào thứ Hai – thứ Sáu, dạng YYYY-MM-DD. Bổ sung lịch nghỉ Tết của công ty vào đây. */
export const HOLIDAYS = ['2027-01-01']
// =============================================================================================

const isWorkday = (d: Date) => d.getDay() !== 0 && d.getDay() !== 6 && !HOLIDAYS.includes(dayKey(d))

/** Hết ngày làm việc kế tiếp. Ví dụ: chiều thứ Sáu → hết thứ Hai */
export function endOfNextWorkday(from: Date | string) {
  const f = new Date(from)
  const d = new Date(f.getFullYear(), f.getMonth(), f.getDate() + 1, 23, 59, 59, 999)
  while (!isWorkday(d)) d.setDate(d.getDate() + 1)
  return d
}

/** Hạn gửi khiếu nại của 1 lỗi đã xác nhận */
export const appealDeadline = (r: ViolationReport) => endOfNextWorkday(r.reviewedAt!)
/** Hạn HR trả lời của 1 báo cáo đang có khiếu nại */
export const replyDeadline = (r: ViolationReport) => endOfNextWorkday(r.appeal!.createdAt)

const WEEKDAY = ['Chủ nhật', 'thứ Hai', 'thứ Ba', 'thứ Tư', 'thứ Năm', 'thứ Sáu', 'thứ Bảy']
/** "hết thứ Hai, 28/12/2026" */
export const fmtDeadline = (d: Date) => `hết ${WEEKDAY[d.getDay()]}, ${fmtDate(d)}`

/** Lỗi này có thuộc về user không: đích danh, hoặc lỗi không rõ người của team user */
export const isMine = (r: ViolationReport, user: Employee) =>
  r.violatorId ? r.violatorId === user.id : r.team === user.team

/** Mỗi lỗi chỉ khiếu nại 1 lần. Lỗi chung của team: thành viên nào trong team cũng khiếu nại được. */
export const canAppeal = (r: ViolationReport, user: Employee, now = new Date()) =>
  r.status === 'confirmed' && !r.appeal && isMine(r, user) && now <= appealDeadline(r)
