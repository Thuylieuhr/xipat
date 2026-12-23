import { violationErrorById, type ViolationReport } from '@/data/mock5S'
import { employeeById, TEAMS } from '@/data/mockEmployees'
import { getPeriod, inPeriod, type Period } from './date'

// ===== Quy tắc tính điểm team — chỉnh ở đây =====
export const SCORE = {
  /** Điểm khởi đầu mỗi quý */
  base: 100,
  /** Điểm chuỗi: cứ đủ `weeks` tuần liên tiếp không có lỗi thì cộng `points` điểm */
  streak: { weeks: 2, points: 5 },
}
// ================================================

export const reportMinus = (errorIds: string[]) => errorIds.reduce((n, id) => n + violationErrorById(id).minus, 0)

/** Điểm cộng cho team phát hiện. Báo lỗi chính team mình thì không được cộng. */
export const reportPlus = (errorIds: string[], reporterTeam: string, violatorTeam: string) =>
  reporterTeam === violatorTeam ? 0 : errorIds.reduce((n, id) => n + violationErrorById(id).plus, 0)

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
 * Chỉ tính báo cáo đã xác nhận, theo thời điểm báo lỗi. Tuần để tính chuỗi phải nằm trọn trong quý và đã kết thúc.
 */
export function scoreTeams(reports: ViolationReport[], quarter: Period, now = new Date()): TeamScore[] {
  const confirmed = reports.filter((r) => r.status === 'confirmed' && inPeriod(r.createdAt, quarter))

  const weeks: Period[] = []
  for (let i = 0; ; i++) {
    const w = getPeriod('week', i, quarter.start)
    if (w.end > quarter.end || w.end > now) break
    if (w.start >= quarter.start) weeks.push(w)
  }

  const scores = TEAMS.map((team) => {
    const entries: ScoreEntry[] = []
    const against = confirmed.filter((r) => r.team === team)

    for (const r of against)
      for (const id of r.errorIds) {
        const e = violationErrorById(id)
        entries.push({ key: `${r.id}-${id}`, kind: 'minus', at: r.createdAt, label: e.name, points: -e.minus })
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
      cleanWeeks = against.some((r) => inPeriod(r.createdAt, w)) ? 0 : cleanWeeks + 1
      if (cleanWeeks > 0 && cleanWeeks % SCORE.streak.weeks === 0)
        entries.push({
          key: `streak-${w.start.getTime()}`,
          kind: 'streak',
          at: new Date(w.end.getTime() - 1).toISOString(),
          label: `${cleanWeeks} tuần liên tiếp không có lỗi`,
          points: SCORE.streak.points,
        })
    }

    const sum = (k: ScoreEntry['kind']) => entries.filter((e) => e.kind === k).reduce((n, e) => n + e.points, 0)
    const [minus, plus, streak] = [sum('minus'), sum('plus'), sum('streak')]
    entries.sort((a, b) => b.at.localeCompare(a.at))
    return { team, rank: 0, minus, plus, streak, total: SCORE.base + minus + plus + streak, cleanWeeks, entries }
  }).sort((a, b) => b.total - a.total || a.team.localeCompare(b.team, 'vi'))

  return scores.map((s) => ({ ...s, rank: scores.findIndex((x) => x.total === s.total) + 1 }))
}
