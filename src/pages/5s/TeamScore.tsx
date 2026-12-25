import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Flame, Gauge, TrendingDown, TrendingUp, Trophy } from 'lucide-react'
import Modal from '@/components/Modal'
import StatCard from '@/components/StatCard'
import { TEAMS } from '@/data/mockEmployees'
import { useReports } from '@/store/fiveS'
import { useCurrentUser } from '@/store/session'
import { fmtDate, getPeriod } from '@/lib/date'
import { SCORE, scoreTeams, type TeamScore } from '@/lib/score'
import { Card, PeriodPicker, RankBadge } from './components'

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0')
const color = (n: number) => (n > 0 ? 'text-green-700' : n < 0 ? 'text-red-600' : 'text-gray-400')

export default function TeamScorePage() {
  const me = useCurrentUser()
  const reports = useReports()
  const [offset, setOffset] = useState(0)
  const quarter = getPeriod('quarter', offset)
  const scores = scoreTeams(reports, quarter)
  const mine = scores.find((s) => s.team === me.team)!

  return (
    <div>
      <div className="mb-6 mt-1.5 flex flex-wrap items-center gap-4">
        <h1 className="text-xl font-bold">Hạng của team</h1>
        <PeriodPicker
          className="md:ml-auto"
          types={['quarter']}
          type="quarter"
          offset={offset}
          label={quarter.label}
          onChange={(_, o) => setOffset(o)}
        />
      </div>

      <div className="mb-2 text-sm font-semibold">{me.team} (team của bạn)</div>
      <section className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:gap-4 lg:grid-cols-5">
        <StatCard label="Điểm hiện có" value={mine.total} icon={Gauge} iconClass="text-brand" />
        <StatCard label="Xếp hạng" value={`${mine.rank}/${TEAMS.length}`} icon={Trophy} iconClass="text-amber-600" />
        <StatCard label="Điểm trừ" value={signed(mine.minus)} icon={TrendingDown} iconClass="text-red-600" />
        <StatCard label="Điểm cộng" value={signed(mine.plus)} icon={TrendingUp} iconClass="text-green-600" />
        <StatCard label="Điểm chuỗi" value={signed(mine.streak)} icon={Flame} iconClass="text-orange-500" />
      </section>

      <RankingTable scores={scores} periodLabel={quarter.label} className="mt-6" />
    </div>
  )
}

/** Bảng xếp hạng đủ các team + xem lịch sử điểm từng team. Dùng ở Hạng của team và Tổng quan. */
export function RankingTable({ scores, periodLabel, className = '' }: { scores: TeamScore[]; periodLabel: string; className?: string }) {
  const me = useCurrentUser()
  const [openTeam, setOpenTeam] = useState<string | null>(null)
  const opened = scores.find((s) => s.team === openTeam)
  return (
    <>
      <Card
        title="Bảng xếp hạng"
        className={className}
        extra={
          <span className="text-xs text-gray-500">
            Mỗi quý bắt đầu với {SCORE.base} điểm.{' '}
            <Link to="/5s/rules" className="font-medium text-brand hover:underline">
              Xem thể lệ & bảng tiêu chí chấm điểm →
            </Link>
          </span>
        }
      >
        <table className="w-full text-left">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="w-14 px-4 py-3 font-semibold md:w-20 md:px-6">Hạng</th>
              <th className="px-3 py-3 font-semibold">Team</th>
              <th className="hidden px-3 py-3 text-right font-semibold md:table-cell">Trừ</th>
              <th className="hidden px-3 py-3 text-right font-semibold md:table-cell">Cộng</th>
              <th className="hidden px-3 py-3 text-right font-semibold md:table-cell">Chuỗi</th>
              <th className="hidden px-3 py-3 text-right font-semibold md:table-cell">Số tuần sạch liên tiếp</th>
              <th className="px-3 py-3 text-right font-semibold">Điểm</th>
              <th className="px-4 py-3 md:w-32 md:px-6" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {scores.map((s) => (
              <tr key={s.team} className={s.team === me.team ? 'bg-blue-50/60' : ''}>
                <td className="px-4 py-3 md:px-6">
                  <RankBadge rank={s.rank} />
                </td>
                <td className="px-3 py-3 font-medium">{s.team}</td>
                {[s.minus, s.plus, s.streak].map((n, i) => (
                  <td key={i} className={`hidden px-3 py-3 text-right md:table-cell ${color(n)}`}>{signed(n)}</td>
                ))}
                <td className="hidden px-3 py-3 text-right text-gray-700 md:table-cell">{s.cleanWeeks}</td>
                <td className="px-3 py-3 text-right text-base font-bold">{s.total}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right md:px-6">
                  <button className="text-[13px] font-medium text-brand hover:underline" onClick={() => setOpenTeam(s.team)}>
                    <span className="hidden md:inline">Xem chi</span><span className="md:hidden">Chi</span> tiết
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {opened && (
        <HistoryModal score={opened} periodLabel={periodLabel} showPlus={me.role === 'hr'} onClose={() => setOpenTeam(null)} />
      )}
    </>
  )
}

/**
 * Lịch sử điểm của 1 team. Từng dòng điểm cộng chỉ hiện cho HR: ghép giờ + tên lỗi với bên bị trừ
 * là đoán ra team của người báo, mà người vi phạm không được biết ai báo.
 */
function HistoryModal({ score: s, periodLabel, showPlus, onClose }: {
  score: TeamScore
  periodLabel: string
  showPlus: boolean
  onClose: () => void
}) {
  const rows = showPlus ? s.entries : s.entries.filter((e) => e.kind !== 'plus')
  return (
    <Modal
      open
      onClose={onClose}
      title={
        <>
          {s.team}
          <span className="ml-2 text-sm font-normal text-gray-500">· {periodLabel} · {s.total} điểm</span>
        </>
      }
    >
      <ul className="divide-y divide-gray-100 text-sm">
        {rows.map((e) => (
          <HistoryRow key={e.key} date={fmtDate(e.at)} label={e.label} points={e.points} />
        ))}
        {!showPlus && s.plus > 0 && <HistoryRow date="Cả quý" label="Tổng điểm cộng nhờ phát hiện lỗi" points={s.plus} />}
        <li className="flex gap-4 py-2.5 text-gray-600">
          <span className="w-24 flex-none">Đầu quý</span>
          <span className="flex-1">Điểm khởi đầu</span>
          <span className="font-semibold">{SCORE.base}</span>
        </li>
      </ul>
    </Modal>
  )
}

function HistoryRow({ date, label, points }: { date: string; label: string; points: number }) {
  return (
    <li className="flex gap-4 py-2.5">
      <span className="w-24 flex-none text-gray-500">{date}</span>
      <span className="flex-1">{label}</span>
      <span className={`font-semibold ${color(points)}`}>{signed(points)}</span>
    </li>
  )
}
