import { VIOLATION_ITEMS, violationErrorById, type ViolationReport } from '@/data/mock5S'
import { employeeById, TEAMS } from '@/data/mockEmployees'
import { dayKey, getPeriod, inPeriod, type Period } from './date'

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

/** Điểm cộng cho team phát hiện. Báo lỗi chính team mình thì không được cộng. */
const reportPlus = (errorIds: string[], reporterTeam: string | undefined, violatorTeam: string) =>
  reporterTeam === violatorTeam ? 0 : errorIds.reduce((n, id) => n + violationErrorById(id).plus, 0)

// ---------- Báo trùng ----------
// Cùng người (hoặc cùng team nếu không rõ ai) + cùng lỗi + cùng ngày vi phạm = cùng 1 lần vi phạm, chỉ tính điểm 1 lần.

type ViolationRef = Pick<ViolationReport, 'violatorId' | 'team' | 'occurredAt'>
const violationKey = (r: ViolationRef, errorId: string) => `${r.violatorId ?? r.team}|${errorId}|${dayKey(r.occurredAt)}`

/** Các báo cáo khác (chưa bị từ chối/huỷ) ghi nhận cùng lần vi phạm, kèm những lỗi bị trùng */
export function duplicatesOf(r: ViolationRef & { id?: string; errorIds: string[] }, reports: ViolationReport[]) {
  const keys = new Set(r.errorIds.map((id) => violationKey(r, id)))
  return reports
    .filter((x) => x.id !== r.id && (x.status === 'pending' || x.status === 'confirmed'))
    .map((report) => ({ report, errorIds: report.errorIds.filter((id) => keys.has(violationKey(report, id))) }))
    .filter((d) => d.errorIds.length > 0)
}

type Owners = { minus: Map<string, string>; plus: Map<string, string> } // lần vi phạm → id báo cáo
const cache = new WeakMap<ViolationReport[], Owners>()

/**
 * Mỗi lần vi phạm được tính vào báo cáo nào:
 * - Điểm trừ gắn với báo cáo được HR xác nhận trước, để thông báo và khiếu nại của người vi phạm không bị nhảy sang báo cáo khác.
 * - Điểm cộng thuộc về báo cáo gửi trước.
 * Khiếu nại được chấp nhận thì mọi báo cáo trùng lần vi phạm đó đều không tính nữa.
 */
function ownersOf(reports: ViolationReport[]): Owners {
  const cached = cache.get(reports)
  if (cached) return cached
  const voided = new Set(
    reports
      .filter((r) => r.status === 'overturned')
      .flatMap((r) => (r.appeal?.errorIds ?? r.errorIds).map((id) => violationKey(r, id))),
  )
  const confirmed = reports.filter((r) => r.status === 'confirmed')
  const firstBy = (time: (r: ViolationReport) => string) => {
    const m = new Map<string, string>()
    for (const r of [...confirmed].sort((a, b) => time(a).localeCompare(time(b))))
      for (const id of r.errorIds) {
        const k = violationKey(r, id)
        if (!voided.has(k) && !m.has(k)) m.set(k, r.id)
      }
    return m
  }
  const owners = { minus: firstBy((r) => r.reviewedAt!), plus: firstBy((r) => r.createdAt) }
  cache.set(reports, owners)
  return owners
}

/** Các lỗi trong báo cáo thực sự bị trừ điểm (bỏ lỗi trùng) */
export const countedErrors = (r: ViolationReport, reports: ViolationReport[]) =>
  r.errorIds.filter((id) => ownersOf(reports).minus.get(violationKey(r, id)) === r.id)

/** Các lỗi trong báo cáo được cộng điểm cho team báo (bỏ lỗi team khác đã báo trước) */
export const creditedErrors = (r: ViolationReport, reports: ViolationReport[]) =>
  r.errorIds.filter((id) => ownersOf(reports).plus.get(violationKey(r, id)) === r.id)

// ---------- Điểm của 1 báo cáo ----------

/**
 * Các lỗi trong báo cáo `r` bị tính tái phạm: cùng người đã mắc cùng lỗi đó vào ngày trước trong quý (theo ngày vi phạm).
 * Lỗi chung của team (không rõ người) không tính tái phạm. Lỗi bị huỷ do khiếu nại không còn được đếm.
 */
export function repeatedErrors(r: ViolationReport, reports: ViolationReport[]) {
  if (!r.violatorId) return []
  const quarter = getPeriod('quarter', 0, new Date(r.occurredAt))
  const day = dayKey(r.occurredAt)
  const before = reports
    .filter((x) => x.status === 'confirmed' && x.violatorId === r.violatorId && inPeriod(x.occurredAt, quarter) && dayKey(x.occurredAt) < day)
    .flatMap((x) => countedErrors(x, reports))
  return countedErrors(r, reports).filter((id) => before.includes(id))
}

/** Điểm trừ của 1 lỗi trong báo cáo, đã tính tái phạm */
const errorMinus = (id: string, repeated: string[]) =>
  violationErrorById(id).minus * (repeated.includes(id) ? SCORE.repeatFactor : 1)

/** Tác động điểm thực tế của 1 báo cáo đã xác nhận */
export function reportImpact(r: ViolationReport, reports: ViolationReport[]) {
  const repeated = repeatedErrors(r, reports)
  return {
    repeated,
    minus: countedErrors(r, reports).reduce((n, id) => n + errorMinus(id, repeated), 0),
    plus: reportPlus(creditedErrors(r, reports), employeeById(r.reporterId)?.team, r.team),
  }
}

/** Tác động điểm nếu HR xác nhận báo cáo này ngay bây giờ */
export function previewImpact(r: ViolationReport, reports: ViolationReport[]) {
  const confirmed: ViolationReport = { ...r, status: 'confirmed', reviewedAt: new Date().toISOString() }
  return reportImpact(confirmed, [...reports.filter((x) => x.id !== r.id), confirmed])
}

// ---------- Điểm team ----------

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
 * Chỉ tính báo cáo đã xác nhận, theo ngày vi phạm (không theo ngày gửi); lỗi báo trùng tính 1 lần.
 * Điểm chuỗi chỉ tính khi tuần/tháng đã kết thúc; tuần phải nằm trọn trong quý. Chuỗi bắt đầu lại mỗi quý.
 */
export function scoreTeams(reports: ViolationReport[], quarter: Period, now = new Date()): TeamScore[] {
  const confirmed = reports.filter((r) => r.status === 'confirmed' && inPeriod(r.occurredAt, quarter))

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
    const against = confirmed.filter((r) => r.team === team && countedErrors(r, reports).length > 0)
    const clean = (p: Period) => !against.some((r) => inPeriod(r.occurredAt, p))
    const endOf = (p: Period) => new Date(p.end.getTime() - 1).toISOString()

    for (const r of against) {
      const repeated = repeatedErrors(r, reports)
      for (const id of countedErrors(r, reports)) {
        const tag = repeated.includes(id) ? ` (cá nhân tái phạm, ×${SCORE.repeatFactor})` : ''
        entries.push({ key: `${r.id}-${id}`, kind: 'minus', at: r.occurredAt, label: violationErrorById(id).name + tag, points: -errorMinus(id, repeated) })
      }
    }

    for (const r of confirmed) {
      if (employeeById(r.reporterId)?.team !== team || r.team === team) continue
      for (const id of creditedErrors(r, reports)) {
        const e = violationErrorById(id)
        entries.push({ key: `${r.id}-${id}-p`, kind: 'plus', at: r.occurredAt, label: `Phát hiện: ${e.name}`, points: e.plus })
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
