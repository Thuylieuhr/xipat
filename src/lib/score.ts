import { violationErrorById, type ViolationReport } from '@/data/mock5S'
import { employeeById, TEAMS } from '@/data/mockEmployees'
import { getPeriod, inPeriod, type Period } from './date'

// ===== Quy tắc tính điểm team — chỉnh ở đây =====
export const SCORE = {
  /** Điểm khởi đầu mỗi quý */
  base: 100,
  /** Mỗi tuần (trọn vẹn, đã kết thúc) team không có lỗi: cộng điểm */
  cleanWeek: 5,
  /** Cả tháng (đã kết thúc) team không có lỗi: cộng thêm, ngoài điểm từng tuần */
  cleanMonth: 10,
  /** Cá nhân tái phạm trong quý: lần thứ n bị trừ điểm × repeatFactor^(n-1) (lần 2 ×2, lần 3 ×4…) */
  repeatFactor: 2,
}
// ================================================

/** Điểm trừ gốc của các lỗi, chưa nhân hệ số tái phạm */
export const reportMinus = (errorIds: string[]) => errorIds.reduce((n, id) => n + violationErrorById(id).minus, 0)

/** Điểm cộng cho team phát hiện. Báo lỗi chính team mình thì không được cộng. */
export const reportPlus = (errorIds: string[], reporterTeam: string, violatorTeam: string) =>
  reporterTeam === violatorTeam ? 0 : errorIds.reduce((n, id) => n + violationErrorById(id).plus, 0)

/**
 * Báo cáo `r` là lần vi phạm thứ mấy của cá nhân trong quý (tính các báo cáo đã xác nhận trước nó) và hệ số nhân.
 * Lỗi chung của team (không rõ người) luôn là ×1. Lỗi bị huỷ do khiếu nại không còn được đếm.
 */
export function repeatInfo(r: Pick<ViolationReport, 'id' | 'violatorId' | 'createdAt'>, reports: ViolationReport[]) {
  if (!r.violatorId) return { nth: 1, factor: 1 }
  const quarter = getPeriod('quarter', 0, new Date(r.createdAt))
  const before = reports.filter(
    (x) =>
      x.id !== r.id &&
      x.status === 'confirmed' &&
      x.violatorId === r.violatorId &&
      inPeriod(x.createdAt, quarter) &&
      (x.createdAt < r.createdAt || (x.createdAt === r.createdAt && x.id < r.id)),
  ).length
  return { nth: before + 1, factor: SCORE.repeatFactor ** before }
}

/** Điểm trừ thực tế của 1 báo cáo (đã nhân hệ số tái phạm) */
export const reportMinusFor = (r: ViolationReport, reports: ViolationReport[]) =>
  reportMinus(r.errorIds) * repeatInfo(r, reports).factor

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

/**
 * Tính điểm mọi team trong 1 quý, xếp hạng giảm dần (bằng điểm = cùng hạng).
 * Chỉ tính báo cáo đã xác nhận, theo thời điểm báo lỗi.
 * Điểm chuỗi: tuần phải nằm trọn trong quý và đã kết thúc; tháng phải đã kết thúc.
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
      const { nth, factor } = repeatInfo(r, reports)
      const suffix = factor > 1 ? ` (cá nhân tái phạm lần ${nth} trong quý, ×${factor})` : ''
      for (const id of r.errorIds) {
        const e = violationErrorById(id)
        entries.push({ key: `${r.id}-${id}`, kind: 'minus', at: r.createdAt, label: e.name + suffix, points: -e.minus * factor })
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
      entries.push({ key: `week-${w.start.getTime()}`, kind: 'streak', at: endOf(w), label: `Tuần ${w.label} không có lỗi`, points: SCORE.cleanWeek })
    }
    for (const m of months)
      if (clean(m))
        entries.push({ key: `month-${m.start.getTime()}`, kind: 'streak', at: endOf(m), label: `${m.label} không có lỗi`, points: SCORE.cleanMonth })

    const sum = (k: ScoreEntry['kind']) => entries.filter((e) => e.kind === k).reduce((n, e) => n + e.points, 0)
    const [minus, plus, streak] = [sum('minus'), sum('plus'), sum('streak')]
    entries.sort((a, b) => b.at.localeCompare(a.at))
    return { team, rank: 0, minus, plus, streak, total: SCORE.base + minus + plus + streak, cleanWeeks, entries }
  }).sort((a, b) => b.total - a.total || a.team.localeCompare(b.team, 'vi'))

  return scores.map((s) => ({ ...s, rank: scores.findIndex((x) => x.total === s.total) + 1 }))
}
