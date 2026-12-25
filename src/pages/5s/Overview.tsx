import { Link } from 'react-router-dom'
import { ArrowRight, Camera, CalendarDays, CircleCheck, Clock, Flame, TriangleAlert, Trophy } from 'lucide-react'
import { TEAMS } from '@/data/mockEmployees'
import { IMAGES } from '@/config/images'
import { useReports } from '@/store/fiveS'
import { useCurrentUser } from '@/store/session'
import { appealDeadline, canAppeal, fmtDeadline, isMine } from '@/lib/appeal'
import { fmtDate, getPeriod, inPeriod } from '@/lib/date'
import { CAMPAIGN, countedErrors, SCORE, scoreTeams } from '@/lib/score'
import { RankBadge } from './components'

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0')

const box = 'block rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-gray-300 hover:shadow md:p-6 '

/** Trang mở đầu. Thứ tự khối trùng với thứ tự menu: hạng của team → báo lỗi → lỗi của tôi → thể lệ */
export default function Overview() {
  const me = useCurrentUser()
  const reports = useReports()

  const quarter = getPeriod('quarter', 0)
  const scores = scoreTeams(reports, quarter)
  const mine = scores.find((s) => s.team === me.team)!
  const above = scores.filter((s) => s.total > mine.total).at(-1)

  const month = getPeriod('month', 0)
  const counted = reports.filter((r) => isMine(r, me) && countedErrors(r, reports).length > 0)
  const errorsThisMonth = counted
    .filter((r) => r.violatorId && inPeriod(r.occurredAt, month))
    .reduce((n, r) => n + countedErrors(r, reports).length, 0)
  const appealable = counted
    .filter((r) => canAppeal(r, me))
    .sort((a, b) => appealDeadline(a).getTime() - appealDeadline(b).getTime())

  return (
    <div className="mx-auto max-w-[1000px]">
      <h1 className="mb-4 mt-1.5 text-xl font-bold md:mb-6">Tổng quan 5S</h1>

      <div className="grid gap-4 md:grid-cols-2">
        <Link to="/5s/score" className={box + 'md:col-span-2'}>
          <Head title="Hạng của team" note={quarter.label} />
          <div className="mt-3 grid gap-4 md:grid-cols-2 md:gap-8">
            <div>
              <div className="flex items-center gap-4">
                <span className="grid h-14 w-14 flex-none place-items-center rounded-xl bg-amber-50 text-amber-600">
                  <Trophy className="h-8 w-8" />
                </span>
                <div className="min-w-0">
                  <div className="font-medium text-gray-600">{me.team}</div>
                  <div className="whitespace-nowrap text-2xl font-bold md:text-3xl">
                    Hạng {mine.rank}<span className="text-lg font-semibold text-gray-400">/{TEAMS.length}</span>
                  </div>
                </div>
                <div className="ml-auto text-right">
                  <div className="text-3xl font-bold text-brand">{mine.total}</div>
                  <div className="text-xs text-gray-500">điểm</div>
                </div>
              </div>
              <p className="mt-3 text-[13px] text-gray-600">
                {above ? `Kém ${above.team} (hạng ${above.rank}) ${above.total - mine.total} điểm.` : 'Team bạn đang dẫn đầu, giữ vững nhé!'}
              </p>
              {/* Điểm team: khởi đầu − trừ + cộng + chuỗi = tổng */}
              <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                {[
                  { label: 'Khởi đầu', value: String(SCORE.base), cls: 'bg-gray-50 text-gray-800' },
                  { label: 'Điểm trừ', value: signed(mine.minus), cls: 'bg-red-50 text-red-600' },
                  { label: 'Điểm cộng', value: signed(mine.plus), cls: 'bg-green-50 text-green-700' },
                  { label: 'Điểm chuỗi', value: signed(mine.streak), cls: 'bg-orange-50 text-orange-600' },
                ].map((p) => (
                  <div key={p.label} className={`rounded-lg px-1 py-2 ${p.cls}`}>
                    <div className="text-lg font-bold leading-tight">{p.value}</div>
                    <div className="text-[11px] text-gray-500">{p.label}</div>
                  </div>
                ))}
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-[13px] text-gray-600">
                <Flame className="h-4 w-4 flex-none text-orange-500" />
                {mine.cleanWeeks > 0 ? `${mine.cleanWeeks} tuần sạch liên tiếp` : 'Chưa có tuần sạch liên tiếp, tuần sạch tới được +' + SCORE.cleanWeeks[0]}
              </p>
            </div>
            <ul className="divide-y divide-gray-100 border-t border-gray-100 md:border-l md:border-t-0 md:pl-8">
              {scores.slice(0, 3).map((s) => (
                <li key={s.team} className="flex items-center gap-3 py-2">
                  <RankBadge rank={s.rank} />
                  <span className={`min-w-0 flex-1 truncate ${s.team === me.team ? 'font-semibold' : ''}`}>{s.team}</span>
                  <b>{s.total}</b>
                </li>
              ))}
            </ul>
          </div>
        </Link>

        <Link
          to="/5s/report"
          className="flex items-center gap-4 rounded-xl bg-brand p-4 text-white shadow-sm transition hover:bg-brand/90 md:col-span-2 md:p-6"
        >
          <span className="grid h-14 w-14 flex-none place-items-center rounded-xl bg-white/15">
            <Camera className="h-8 w-8" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-lg font-bold">Báo lỗi</span>
            <span className="block text-[13px] text-white/80">Chụp ảnh, chọn lỗi, gửi HR. Báo đúng lỗi của team khác thì team bạn được cộng điểm.</span>
          </span>
          <ArrowRight className="h-6 w-6 flex-none" />
        </Link>

        <Link to="/5s/my-violations" className={box}>
          <Head title="Lỗi của tôi" note={month.label} />
          <div className="mt-3 flex items-center gap-4">
            <span className={`grid h-14 w-14 flex-none place-items-center rounded-xl ${errorsThisMonth ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
              {errorsThisMonth ? <TriangleAlert className="h-8 w-8" /> : <CircleCheck className="h-8 w-8" />}
            </span>
            <div className="text-3xl font-bold">
              {errorsThisMonth} <span className="text-base font-medium text-gray-500">lỗi</span>
            </div>
          </div>
          {appealable.length > 0 && (
            <p className="mt-3 flex items-start gap-1.5 text-[13px] text-amber-700">
              <Clock className="mt-0.5 h-4 w-4 flex-none" />
              {appealable.length} lỗi còn khiếu nại được, hạn gần nhất {fmtDeadline(appealDeadline(appealable[0]))}
            </p>
          )}
        </Link>

        <Link to="/5s/rules" className={box}>
          <Head title={`Thể lệ ${CAMPAIGN.name}`} />
          {IMAGES.rulesBanner && <img src={IMAGES.rulesBanner} alt="" className="mt-3 aspect-[16/7] w-full rounded-lg object-cover object-top" />}
          <p className="mt-3 flex items-center gap-1.5 text-[13px] text-gray-600">
            <CalendarDays className="h-4 w-4 flex-none" />
            {fmtDate(CAMPAIGN.start)} – {fmtDate(CAMPAIGN.end)} · Giải thưởng {CAMPAIGN.prize.toLocaleString('vi-VN')}đ
          </p>
        </Link>
      </div>
    </div>
  )
}

function Head({ title, note }: { title: string; note?: string }) {
  return (
    <div className="flex items-center gap-2">
      <h2 className="text-base font-bold">{title}</h2>
      {note && <span className="text-[13px] text-gray-500">{note}</span>}
      <ArrowRight className="ml-auto h-4 w-4 text-gray-400" />
    </div>
  )
}
