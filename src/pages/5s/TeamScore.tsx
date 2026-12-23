import { Fragment, useState } from 'react'
import { Flame, Gauge, TrendingDown, TrendingUp, Trophy } from 'lucide-react'
import Modal from '@/components/Modal'
import StatCard from '@/components/StatCard'
import { VIOLATION_GROUPS } from '@/data/mock5S'
import { TEAMS } from '@/data/mockEmployees'
import { useReports } from '@/store/fiveS'
import { useCurrentUser } from '@/store/session'
import { fmtDate, getPeriod } from '@/lib/date'
import { SCORE, scoreTeams, type TeamScore } from '@/lib/score'
import { Card, PeriodPicker } from './components'

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0')
const color = (n: number) => (n > 0 ? 'text-green-700' : n < 0 ? 'text-red-600' : 'text-gray-400')
const RANK_CLS: Record<number, string> = {
  1: 'bg-amber-100 text-amber-800',
  2: 'bg-gray-200 text-gray-700',
  3: 'bg-orange-100 text-orange-800',
}

export default function TeamScorePage() {
  const me = useCurrentUser()
  const reports = useReports()
  const [offset, setOffset] = useState(0)
  const [openTeam, setOpenTeam] = useState<string | null>(null)
  const quarter = getPeriod('quarter', offset)
  const scores = scoreTeams(reports, quarter)
  const mine = scores.find((s) => s.team === me.team)!
  const opened = scores.find((s) => s.team === openTeam)

  return (
    <div>
      <div className="mb-6 mt-1.5 flex flex-wrap items-center gap-4">
        <h1 className="text-xl font-bold">Điểm 5S theo team</h1>
        <PeriodPicker
          className="ml-auto"
          types={['quarter']}
          type="quarter"
          offset={offset}
          label={quarter.label}
          onChange={(_, o) => setOffset(o)}
        />
      </div>

      <div className="mb-2 text-sm font-semibold">{me.team} (team của bạn)</div>
      <section className="grid grid-cols-5 gap-4">
        <StatCard label="Điểm hiện có" value={mine.total} icon={Gauge} iconClass="text-brand" />
        <StatCard label="Xếp hạng" value={`${mine.rank}/${TEAMS.length}`} icon={Trophy} iconClass="text-amber-600" />
        <StatCard label="Điểm trừ" value={signed(mine.minus)} icon={TrendingDown} iconClass="text-red-600" />
        <StatCard label="Điểm cộng" value={signed(mine.plus)} icon={TrendingUp} iconClass="text-green-600" />
        <StatCard label="Điểm chuỗi" value={signed(mine.streak)} icon={Flame} iconClass="text-orange-500" />
      </section>

      <Card
        title="Bảng xếp hạng"
        className="mt-6"
        extra={
          <span className="text-xs text-gray-500">
            Mỗi quý bắt đầu với {SCORE.base} điểm. Mỗi tuần không có lỗi +{SCORE.cleanWeek}, cả tháng không có lỗi thêm +{SCORE.cleanMonth}.
            Cá nhân tái phạm trong quý: lần 2 trừ ×{SCORE.repeatFactor}, lần 3 ×{SCORE.repeatFactor ** 2}…
          </span>
        }
      >
        <table className="w-full text-left">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="w-20 px-6 py-3 font-semibold">Hạng</th>
              <th className="px-3 py-3 font-semibold">Team</th>
              <th className="px-3 py-3 text-right font-semibold">Trừ</th>
              <th className="px-3 py-3 text-right font-semibold">Cộng</th>
              <th className="px-3 py-3 text-right font-semibold">Chuỗi</th>
              <th className="px-3 py-3 text-right font-semibold">Số tuần sạch liên tiếp</th>
              <th className="px-3 py-3 text-right font-semibold">Điểm</th>
              <th className="w-32 px-6 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {scores.map((s) => (
              <tr key={s.team} className={s.team === me.team ? 'bg-blue-50/60' : ''}>
                <td className="px-6 py-3">
                  <span className={`grid h-7 w-7 place-items-center rounded-full text-[13px] font-semibold ${RANK_CLS[s.rank] ?? 'text-gray-500'}`}>
                    {s.rank}
                  </span>
                </td>
                <td className="px-3 py-3 font-medium">{s.team}</td>
                {[s.minus, s.plus, s.streak].map((n, i) => (
                  <td key={i} className={`px-3 py-3 text-right ${color(n)}`}>{signed(n)}</td>
                ))}
                <td className="px-3 py-3 text-right text-gray-700">{s.cleanWeeks}</td>
                <td className="px-3 py-3 text-right text-base font-bold">{s.total}</td>
                <td className="px-6 py-3 text-right">
                  <button className="text-[13px] font-medium text-brand hover:underline" onClick={() => setOpenTeam(s.team)}>
                    Xem chi tiết
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <CriteriaTable />

      {opened && (
        <HistoryModal score={opened} periodLabel={quarter.label} showPlus={me.role === 'hr'} onClose={() => setOpenTeam(null)} />
      )}
    </div>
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

function CriteriaTable() {
  return (
    <Card title="Bảng tiêu chí chấm điểm" className="mt-6">
      <table className="w-full text-left">
        <thead className="bg-gray-50 text-xs uppercase text-gray-500">
          <tr>
            <th className="w-[20%] px-6 py-3 font-semibold">Hạng mục</th>
            <th className="px-3 py-3 font-semibold">Tiêu chuẩn</th>
            <th className="w-[26%] px-3 py-3 font-semibold">Lỗi</th>
            <th className="whitespace-nowrap px-3 py-3 text-right font-semibold">Team vi phạm</th>
            <th className="whitespace-nowrap px-6 py-3 text-right font-semibold">Team phát hiện</th>
          </tr>
        </thead>
        <tbody>
          {VIOLATION_GROUPS.map((g) => (
            <Fragment key={g.key}>
              <tr className="border-t border-gray-100 bg-gray-50/60">
                <td colSpan={5} className="px-6 py-2 text-xs font-semibold uppercase text-gray-500">{g.title}</td>
              </tr>
              {g.items.map((it) =>
                it.errors.map((e, i) => (
                  <tr key={e.id} className={`align-top ${i === 0 ? 'border-t border-gray-100' : ''}`}>
                    {i === 0 && (
                      <>
                        <td rowSpan={it.errors.length} className="px-6 py-3 font-medium">{it.id}. {it.name}</td>
                        <td rowSpan={it.errors.length} className="px-3 py-3 text-[13px] text-gray-600">
                          <ul className="list-disc space-y-1 pl-4">
                            {it.standards.map((s) => (
                              <li key={s}>{s}</li>
                            ))}
                          </ul>
                        </td>
                      </>
                    )}
                    <td className="px-3 py-3">{e.name}</td>
                    <td className="px-3 py-3 text-right font-semibold text-red-600">−{e.minus}</td>
                    <td className="px-6 py-3 text-right font-semibold text-green-700">+{e.plus}</td>
                  </tr>
                )),
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
    </Card>
  )
}
