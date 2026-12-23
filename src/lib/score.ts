import { VIOLATION_ITEMS, violationErrorById, type ViolationReport } from '@/data/mock5S'
import { employeeById, TEAMS } from '@/data/mockEmployees'
import { getPeriod, inPeriod, type Period } from './date'

// ===== Thể lệ 5S Champion — chỉnh ở đây, màn Thể lệ và Điểm team tự cập nhật theo =====
export const CAMPAIGN = {
  name: '5S Champion',
  start: new Date(2027, 0, 1), // 01/01/2027
  end: new Date(2027, 2, 31), // 31/03/2027 (ngày cuối, tính cả ngày này)
  prize: 2_000_000, // VNĐ, cho team điểm cao nhất
}

export const SCORE = {
  /** Điểm khởi đầu mỗi quý */
  base: 100,
  /** Tuần sạch (thứ Hai – Chủ nhật) liên tiếp thứ 1, 2, …; vượt quá mảng thì lấy mức cuối */
  cleanWeeks: [5, 10],
  /** Tháng sạch liên tiếp thứ 1, 2, 3 */
  cleanMonths: [20, 30, 40],
  /** Cùng một người lặp lại cùng một lỗi trong quý: từ lần 2 trừ × repeatFactor, không tăng thêm */
  repeatFactor: 2,
}
// =====================================================================================

/** Mức điểm chuỗi cho lần sạch liên tiếp thứ n (n ≥ 1) */
export const streakPoints = (steps: number[], n: number) => steps[Math.min(n, steps.length) - 1]

const allErrors = VIOLATION_ITEMS.flatMap((i) => i.errors)
/** Khoảng điểm trừ / điểm cộng của 1 lỗi, lấy từ bảng tiêu chí */
export const POINT_RANGE = {
  minus: [Math.min(...allErrors.map((e) => e.minus)), Math.max(...allErrors.map((e) => e.minus))],
  plus: [Math.min(...allErrors.map((e) => e.plus)), Math.max(...allErrors.map((e) => e.plus))],
}

/** Điểm trừ gốc của các lỗi, chưa tính tái phạm */
export const reportMinus = (errorIds: string[]) => errorIds.reduce((n, id) => n + violationErrorById(id).minus, 0)

/** Điểm cộng cho team phát hiện. Báo lỗi chính team mình thì không được cộng. */
export const reportPlus = (errorIds: string[], reporterTeam: string, violatorTeam: string) =>
  reporterTeam === violatorTeam ? 0 : errorIds.reduce((n, id) => n + violationErrorById(id).plus, 0)

/**
 * Các lỗi trong báo cáo `r` bị tính tái phạm: cùng người đã bị xác nhận cùng lỗi đó trước đây trong quý.
 * Lỗi chung của team (không rõ người) không tính tái phạm. Lỗi bị huỷ do khiếu nại không còn được đếm.
 */
export function repeatedErrors(r: Pick<ViolationReport, 'id' | 'violatorId' | 'createdAt' | 'errorIds'>, reports: ViolationReport[]) {
  if (!r.violatorId) return []
  const quarter = getPeriod('quarter', 0, new Date(r.createdAt))
  const before = reports.filter(
    (x) =>
      x.id !== r.id &&
      x.status === 'confirmed' &&
      x.violatorId === r.violatorId &&
      inPeriod(x.createdAt, quarter) &&
      (x.createdAt < r.createdAt || (x.createdAt === r.createdAt && x.id < r.id)),
  )
  return r.errorIds.filter((id) => before.some((x) => x.errorIds.includes(id)))
}

/** Điểm trừ của 1 lỗi trong báo cáo, đã tính tái phạm */
const errorMinus = (id: string, repeated: string[]) =>
  violationErrorById(id).minus * (repeated.includes(id) ? SCORE.repeatFactor : 1)

/** Điểm trừ thực tế của 1 báo cáo (đã tính tái phạm) */
export function reportMinusFor(r: ViolationReport, reports: ViolationReport[]) {
  const repeated = repeatedErrors(r, reports)
  return r.errorIds.reduce((n, id) => n + errorMinus(id, repeated), 0)
}

export type ScoreEntry = { key: string; kind: 'minus' | 'plus' | 'streak'; at: string; label: string; points: number }
export type TeamScore = {
  team: string
  rank: number
  minus: number
  plus: number
  streak: number
  total: number
  cleanWeeks: number // số tuần sạch liên tiếp tính đến tuần trọn vẹn gần nhất
  entries: ScoreEntry[] // mới nhất trước
}

const short = (d: Date) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`

/**
 * Tính điểm mọi team trong 1 quý, xếp hạng giảm dần (bằng điểm = cùng hạng).
 * Chỉ tính báo cáo đã xác nhận, theo thời điểm báo lỗi.
 * Điểm chuỗi chỉ tính khi tuần/tháng đã kết thúc; tuần phải nằm trọn trong quý. Chuỗi bắt đầu lại mỗi quý.
 */
export function scoreTeams(reports: ViolationReport[], quarter: Period, now = new Date()): TeamScore[] {
  const confirmed = reports.filter((r) => r.status === 'confirmed' && inPeriod(r.createdAt, quarter))

  const weeks: Period[] = []
  for (let i = 0; ; i++) {
    const w = getPeriod('week', i, quarter.start)
    if (w.end > quarter.end || w.end > now) break
    if (w.start >= quarter.start) weeks.push(w)
  }
  const months = [0, 1, 2]
    .map((k) => getPeriod('month', 0, new Date(quarter.start.getFullYear(), quarter.start.getMonth() + k, 1)))
    .filter((m) => m.end <= now)

  const scores = TEAMS.map((team) => {
    const entries: ScoreEntry[] = []
    const against = confirmed.filter((r) => r.team === team)
    const clean = (p: Period) => !against.some((r) => inPeriod(r.createdAt, p))
    const endOf = (p: Period) => new Date(p.end.getTime() - 1).toISOString()

    for (const r of against) {
      const repeated = repeatedErrors(r, reports)
      for (const id of r.errorIds) {
        const tag = repeated.includes(id) ? ` (cá nhân tái phạm, ×${SCORE.repeatFactor})` : ''
        entries.push({ key: `${r.id}-${id}`, kind: 'minus', at: r.createdAt, label: violationErrorById(id).name + tag, points: -errorMinus(id, repeated) })
      }
    }

    for (const r of confirmed) {
      if (employeeById(r.reporterId)?.team !== team || r.team === team) continue
      for (const id of r.errorIds) {
        const e = violationErrorById(id)
        entries.push({ key: `${r.id}-${id}-p`, kind: 'plus', at: r.createdAt, label: `Phát hiện: ${e.name}`, points: e.plus })
      }
    }

    let cleanWeeks = 0
    for (const w of weeks) {
      if (!clean(w)) {
        cleanWeeks = 0
        continue
      }
      cleanWeeks++
      const last = new Date(w.end.getTime() - 86_400_000)
      entries.push({
        key: `week-${w.start.getTime()}`,
        kind: 'streak',
        at: endOf(w),
        label: `Tuần ${short(w.start)} – ${short(last)} sạch${cleanWeeks > 1 ? ` (${cleanWeeks} tuần liên tiếp)` : ''}`,
        points: streakPoints(SCORE.cleanWeeks, cleanWeeks),
      })
    }

    let cleanMonths = 0
    for (const m of months) {
      if (!clean(m)) {
        cleanMonths = 0
        continue
      }
      cleanMonths++
      entries.push({
        key: `month-${m.start.getTime()}`,
        kind: 'streak',
        at: endOf(m),
        label: `${m.label} sạch${cleanMonths > 1 ? ` (${cleanMonths} tháng liên tiếp)` : ''}`,
        points: streakPoints(SCORE.cleanMonths, cleanMonths),
      })
    }

    const sum = (k: ScoreEntry['kind']) => entries.filter((e) => e.kind === k).reduce((n, e) => n + e.points, 0)
    const [minus, plus, streak] = [sum('minus'), sum('plus'), sum('streak')]
    entries.sort((a, b) => b.at.localeCompare(a.at))
    return { team, rank: 0, minus, plus, streak, total: SCORE.base + minus + plus + streak, cleanWeeks, entries }
  }).sort((a, b) => b.total - a.total || a.team.localeCompare(b.team, 'vi'))

  return scores.map((s) => ({ ...s, rank: scores.findIndex((x) => x.total === s.total) + 1 }))
}
