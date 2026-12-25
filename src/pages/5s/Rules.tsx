import { Link } from 'react-router-dom'
import {
  CalendarDays, Check, Clock, Crown, Flag, Flame, MessageSquareWarning, Repeat, ShieldCheck, Trophy, TrendingDown, TrendingUp, X,
  type LucideIcon,
} from 'lucide-react'
import XipatLogo from '@/components/XipatLogo'
import { IMAGES } from '@/config/images'
import { fmtDate } from '@/lib/date'
import { APPEAL_TERM } from '@/lib/appeal'
import { CAMPAIGN, POINT_RANGE, SCORE, streakPoints } from '@/lib/score'
import { btn, CriteriaTable } from './components'

const money = (n: number) => `${n.toLocaleString('vi-VN')}đ`

/** Thể lệ 5S Champion — mọi nhân viên đều xem được. Số liệu lấy từ CAMPAIGN / SCORE nên luôn khớp với cách tính điểm. */
export default function Rules() {
  return (
    <div className="space-y-6 pb-10">
      <Hero />

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <KeyTile n={1} icon={CalendarDays} tone="blue" title="Thời gian tính điểm">
          <div className="text-lg font-bold text-blue-950 md:text-xl">
            {fmtDate(CAMPAIGN.start)} – {fmtDate(CAMPAIGN.end)}
          </div>
        </KeyTile>
        <KeyTile n={2} icon={Trophy} tone="amber" title="Giải thưởng">
          <div className="text-xl font-bold text-amber-700">{money(CAMPAIGN.prize)}</div>
          <div className="text-[13px] text-gray-600">cho team có điểm cao nhất</div>
        </KeyTile>
        <KeyTile n={3} icon={Flag} tone="indigo" title="Điểm khởi đầu">
          <div className="text-xl font-bold text-indigo-900">{SCORE.base} điểm</div>
          <div className="text-[13px] text-gray-600">cho mỗi team</div>
        </KeyTile>
      </section>

      <Formula />

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <RuleCard n={4} icon={TrendingDown} tone="red" title="Điểm trừ">
          <p>
            <Pts tone="red">−{POINT_RANGE.minus[0]} đến −{POINT_RANGE.minus[1]}</Pts> điểm mỗi lỗi, tuỳ mức độ (xem bảng tiêu chí bên dưới).
          </p>
          <Bullet icon={ShieldCheck}>Chỉ trừ điểm khi <b>HR đã xác nhận</b> lỗi.</Bullet>
          <Bullet icon={CalendarDays}>Tính theo <b>ngày vi phạm</b>, không theo ngày gửi báo cáo.</Bullet>
          <Bullet icon={Check}><b>Không phạt tiền</b> cá nhân.</Bullet>
        </RuleCard>

        <RuleCard n={6} icon={TrendingUp} tone="green" title="Điểm cộng">
          <p>
            Báo đúng lỗi của <b>team khác</b>: <Pts tone="green">+{POINT_RANGE.plus[0]} đến +{POINT_RANGE.plus[1]}</Pts> điểm mỗi lỗi.
          </p>
          <Bullet icon={Repeat}>
            Nhiều người báo cùng một lỗi của cùng một người trong ngày: chỉ tính <b>1 lần</b>, cộng cho <b>team báo trước</b>.
          </Bullet>
          <Bullet icon={X} muted>Báo lỗi của chính team mình thì không được cộng.</Bullet>
        </RuleCard>

        <RuleCard n={5} icon={Repeat} tone="rose" title="Tái phạm">
          <p>
            <b>Cùng một người</b> lặp lại <b>cùng một lỗi</b> trong quý: từ lần 2 trừ <b>gấp {SCORE.repeatFactor}</b>, không tăng thêm nữa.
          </p>
          <RepeatDemo />
        </RuleCard>

        <RuleCard n={8} icon={MessageSquareWarning} tone="sky" title="Khiếu nại">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TimeBox label="để gửi khiếu nại, tính từ lúc nhận thông báo" />
            <TimeBox label="để HR trả lời, tính từ lúc nhận khiếu nại" />
          </div>
          <Bullet icon={CalendarDays}>
            Hạn là <b>hết ngày làm việc kế tiếp</b>. Ví dụ HR duyệt chiều thứ Sáu thì hạn khiếu nại là hết thứ Hai.
          </Bullet>
        </RuleCard>
      </section>

      <StreakSection />
      <Example />

      <div className="flex justify-center">
        <Link to="/5s/score" className={btn.primary}>
          <Trophy className="h-4 w-4" /> Xem bảng xếp hạng các team
        </Link>
      </div>

      <CriteriaTable />
    </div>
  )
}

// ---------- Banner ----------

function Hero() {
  if (IMAGES.rulesBanner)
    return (
      <img
        src={IMAGES.rulesBanner}
        alt={`${CAMPAIGN.name}: cùng team chinh phục đỉnh 5S`}
        className="w-full rounded-2xl shadow-sm ring-1 ring-blue-100"
      />
    )
  return (
    <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-sky-100 via-blue-50 to-indigo-100 px-10 pb-9 pt-7 ring-1 ring-blue-100">
      <XipatLogo className="text-[26px]" />
      <div className="relative z-10 mt-5 max-w-[560px]">
        <div className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-blue-800 to-blue-500 py-1.5 pl-5 pr-4 text-white shadow-lg shadow-blue-500/30">
          <span className="text-[28px] font-black italic leading-none">5S</span>
          <span className="text-xl font-extrabold italic tracking-wide">CHAMPION</span>
          <Crown className="-mt-5 h-7 w-7 -rotate-12 fill-amber-300 text-amber-400" />
        </div>
        <h1 className="mt-4 text-[38px] font-black italic leading-[1.15] text-blue-950">
          Cùng Team chinh phục
          <br />
          đỉnh{' '}
          <span className="text-blue-600 underline decoration-amber-400 decoration-[5px] underline-offset-[10px]">5S!</span>
        </h1>
        <div className="mt-7 flex flex-wrap gap-3">
          <div className="flex items-center gap-3 rounded-xl bg-white/80 px-4 py-2.5 shadow-sm ring-1 ring-blue-100">
            <CalendarDays className="h-8 w-8 rounded-lg bg-blue-600 p-1.5 text-white" />
            <div>
              <div className="text-xs font-medium text-blue-700">Thời gian tính điểm</div>
              <div className="text-[15px] font-bold text-blue-950">
                {fmtDate(CAMPAIGN.start)} – {fmtDate(CAMPAIGN.end)}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-gradient-to-r from-amber-100 to-yellow-50 px-4 py-2.5 shadow-sm ring-1 ring-amber-300">
            <Trophy className="h-8 w-8 rounded-lg bg-amber-400 p-1.5 text-white" />
            <div>
              <div className="text-xs font-medium text-amber-800">Phần thưởng cho team xuất sắc nhất quý</div>
              <div className="text-xl font-black text-red-600">{money(CAMPAIGN.prize)}</div>
            </div>
          </div>
        </div>
      </div>
      <Mountain />
    </section>
  )
}

/** Ngọn núi cắm cờ 5S, vẽ bằng SVG */
function Mountain() {
  return (
    <svg viewBox="0 0 400 280" className="pointer-events-none absolute bottom-0 right-4 hidden h-[300px] md:block" aria-hidden>
      <circle cx="330" cy="70" r="34" fill="#fde68a" opacity=".55" />
      <path d="M150 90 q20 -12 40 0 q14 -10 28 2" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".8" />
      <path d="M0 280 L90 160 L150 215 L215 140 L300 225 L400 165 L400 280Z" fill="#bfdbfe" />
      <path d="M70 280 L220 64 L370 280Z" fill="#3b82f6" />
      <path d="M220 64 L70 280 L195 280Z" fill="#1d4ed8" />
      <path d="M220 64 L187 112 L203 106 L219 120 L236 104 L254 113Z" fill="#fff" />
      <path d="M130 272 L190 232 L160 196 L208 160 L196 124" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="1 9" strokeLinecap="round" />
      {[[190, 232], [160, 196], [208, 160]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="4" fill="#fff" stroke="#93c5fd" strokeWidth="2" />
      ))}
      <line x1="220" y1="66" x2="220" y2="6" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
      <path d="M221 8 h62 l-12 17 l12 17 h-62Z" fill="#ef4444" />
      <text x="238" y="32" fill="#fff" fontSize="17" fontWeight="900" fontStyle="italic">5S</text>
      <g stroke="#facc15" strokeWidth="4" strokeLinecap="round">
        <line x1="196" y1="18" x2="184" y2="10" />
        <line x1="194" y1="32" x2="180" y2="32" />
        <line x1="198" y1="4" x2="192" y2="-6" />
      </g>
    </svg>
  )
}

// ---------- Khối dùng lại ----------

const TONE = {
  blue: 'bg-blue-600',
  amber: 'bg-amber-500',
  indigo: 'bg-indigo-600',
  red: 'bg-red-500',
  rose: 'bg-rose-600',
  green: 'bg-emerald-600',
  sky: 'bg-sky-600',
  orange: 'bg-orange-500',
}
type Tone = keyof typeof TONE

function NumBadge({ n, tone }: { n: number; tone: Tone }) {
  return <span className={`grid h-6 w-6 flex-none place-items-center rounded-full text-xs font-bold text-white ${TONE[tone]}`}>{n}</span>
}

function KeyTile({ n, icon: Icon, tone, title, children }: { n: number; icon: LucideIcon; tone: Tone; title: string; children: React.ReactNode }) {
  return (
    <div className="relative rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
        <NumBadge n={n} tone={tone} />
        {title}
      </div>
      <div className="mt-2.5">{children}</div>
      <Icon className={`absolute right-4 top-3 h-9 w-9 rounded-xl p-2 md:right-5 md:top-5 md:h-10 md:w-10 text-white ${TONE[tone]}`} />
    </div>
  )
}

function RuleCard({ n, icon: Icon, tone, title, children }: { n: number; icon: LucideIcon; tone: Tone; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center gap-2.5">
        <NumBadge n={n} tone={tone} />
        <h2 className="text-base font-bold">{title}</h2>
        <Icon className={`ml-auto h-9 w-9 rounded-lg p-2 text-white ${TONE[tone]}`} />
      </div>
      <div className="space-y-2.5 text-[14px] leading-relaxed text-gray-700">{children}</div>
    </section>
  )
}

function Pts({ tone, children }: { tone: 'red' | 'green' | 'orange'; children: React.ReactNode }) {
  const cls = { red: 'bg-red-50 text-red-600', green: 'bg-emerald-50 text-emerald-700', orange: 'bg-orange-50 text-orange-600' }[tone]
  return <b className={`whitespace-nowrap rounded px-1.5 py-0.5 ${cls}`}>{children}</b>
}

function Bullet({ icon: Icon, muted, children }: { icon: LucideIcon; muted?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <Icon className={`mt-0.5 h-4 w-4 flex-none ${muted ? 'text-gray-400' : 'text-emerald-600'}`} />
      <span>{children}</span>
    </div>
  )
}

function TimeBox({ label }: { label: string }) {
  return (
    <div className="rounded-lg bg-sky-50 px-4 py-3 ring-1 ring-sky-100">
      <div className="flex items-center gap-1.5 text-xl font-black text-sky-700">
        <Clock className="h-5 w-5" /> {APPEAL_TERM}
      </div>
      <div className="mt-1 text-[13px] leading-snug text-gray-600">{label}</div>
    </div>
  )
}

// ---------- Công thức ----------

function Formula() {
  const parts: { label: string; value: string; cls: string; op?: string }[] = [
    { label: 'Khởi đầu', value: String(SCORE.base), cls: 'bg-indigo-50 text-indigo-900 ring-indigo-100' },
    { op: '−', label: 'Điểm trừ', value: 'lỗi bị xác nhận', cls: 'bg-red-50 text-red-700 ring-red-100' },
    { op: '+', label: 'Điểm cộng', value: 'phát hiện lỗi', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-100' },
    { op: '+', label: 'Điểm chuỗi', value: 'tuần & tháng sạch', cls: 'bg-orange-50 text-orange-700 ring-orange-100' },
  ]
  return (
    <section className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white px-6 py-4 shadow-sm">
      <span className="mr-1 text-sm font-bold text-gray-800">Điểm team =</span>
      {parts.map((p) => (
        <span key={p.label} className="flex items-center gap-3">
          {p.op && <span className="text-xl font-bold text-gray-400">{p.op}</span>}
          <span className={`rounded-lg px-3.5 py-1.5 ring-1 ${p.cls}`}>
            <span className="block text-[11px] font-semibold uppercase opacity-70">{p.label}</span>
            <span className="block text-[15px] font-bold">{p.value}</span>
          </span>
        </span>
      ))}
    </section>
  )
}

// ---------- Tái phạm ----------

function RepeatDemo() {
  const minus = 5
  const steps = [1, 2, 3].map((n) => ({ n, pts: minus * (n === 1 ? 1 : SCORE.repeatFactor) }))
  return (
    <div className="rounded-lg bg-rose-50/60 px-4 py-3">
      <div className="mb-2 text-xs text-gray-500">Ví dụ lỗi −{minus} điểm, cùng một người mắc lại trong quý:</div>
      <div className="flex items-end gap-2">
        {steps.map((s) => (
          <div key={s.n} className="flex-1 text-center">
            <div className="mx-auto w-full rounded-t-md bg-rose-400/80" style={{ height: s.pts * 4 }} />
            <div className="mt-1 text-sm font-bold text-red-600">−{s.pts}</div>
            <div className="text-xs text-gray-500">Lần {s.n}{s.n === 3 && ', 4…'}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ---------- Điểm chuỗi ----------

function StreakSection() {
  // Minh hoạ: 3 tuần sạch, 1 tuần có lỗi, rồi sạch lại
  let run = 0
  const weeks = [true, true, true, false, true, true].map((clean, i) => {
    run = clean ? run + 1 : 0
    return { i: i + 1, clean, pts: clean ? streakPoints(SCORE.cleanWeeks, run) : 0, restart: clean && run === 1 && i > 0 }
  })
  const maxW = Math.max(...SCORE.cleanWeeks)
  const months = SCORE.cleanMonths.map((pts, i) => ({ i: i + 1, pts }))
  const maxM = Math.max(...SCORE.cleanMonths)

  return (
    <section className="rounded-xl border border-orange-200 bg-gradient-to-br from-orange-50 via-white to-amber-50 p-4 md:p-6 shadow-sm">
      <div className="mb-1 flex items-center gap-2.5">
        <NumBadge n={7} tone="orange" />
        <h2 className="text-base font-bold">Điểm chuỗi: cộng cả tuần và tháng</h2>
        <Flame className="ml-auto h-9 w-9 rounded-lg bg-orange-500 p-2 text-white" />
      </div>
      <p className="mb-5 text-[14px] text-gray-600">Team không có lỗi nào được xác nhận trong tuần / tháng thì được cộng điểm chuỗi. Sạch càng lâu càng nhiều điểm.</p>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[3fr_2fr]">
        <div className="rounded-lg bg-white p-3 ring-1 ring-orange-100 md:p-5">
          <div className="text-sm font-bold text-gray-800">Theo tuần (thứ Hai – Chủ nhật)</div>
          <div className="mt-1 text-[13px] text-gray-600">
            Tuần sạch đầu tiên <Pts tone="orange">+{SCORE.cleanWeeks[0]}</Pts>, từ tuần sạch thứ 2 liên tiếp mỗi tuần{' '}
            <Pts tone="orange">+{SCORE.cleanWeeks[SCORE.cleanWeeks.length - 1]}</Pts>
          </div>
          <div className="mt-5 flex h-[150px] items-end gap-1.5 md:gap-3">
            {weeks.map((w) => (
              <div key={w.i} className="flex flex-1 flex-col items-center">
                <span className={`mb-1 text-sm font-bold ${w.clean ? 'text-orange-600' : 'text-gray-400'}`}>{w.clean ? `+${w.pts}` : '0'}</span>
                <div
                  className={`w-full rounded-t-md ${w.clean ? 'bg-gradient-to-t from-orange-500 to-amber-300' : 'border-2 border-dashed border-red-300 bg-red-50'}`}
                  style={{ height: w.clean ? (w.pts / maxW) * 90 : 24 }}
                />
                <div className="mt-1.5 flex items-center gap-1 text-xs font-medium text-gray-600">
                  {w.clean ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <X className="h-3.5 w-3.5 text-red-500" />}
                  Tuần {w.i}
                </div>
                <div className="h-4 text-[11px] text-gray-400">{!w.clean ? 'có lỗi' : w.restart ? 'tính lại' : ''}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg bg-white p-3 ring-1 ring-orange-100 md:p-5">
          <div className="text-sm font-bold text-gray-800">Theo tháng</div>
          <div className="mt-1 text-[13px] text-gray-600">Tháng sạch liên tiếp thứ 1, 2, 3</div>
          <div className="mt-5 flex h-[150px] items-end gap-1.5 md:gap-3">
            {months.map((m) => (
              <div key={m.i} className="flex flex-1 flex-col items-center">
                <span className="mb-1 text-lg font-black text-orange-600">+{m.pts}</span>
                <div className="w-full rounded-t-md bg-gradient-to-t from-orange-600 to-amber-400" style={{ height: (m.pts / maxM) * 90 }} />
                <div className="mt-1.5 text-xs font-medium text-gray-600">Tháng thứ {m.i}</div>
                <div className="h-4" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 text-[13px] md:grid-cols-2">
        <div className="flex items-start gap-2 rounded-lg bg-red-50 px-4 py-3 text-red-800">
          <X className="mt-0.5 h-4 w-4 flex-none" />
          Có lỗi thì tuần đó và tháng đó không được điểm chuỗi. Lần sạch tiếp theo tính lại từ mức đầu.
        </div>
        <div className="flex items-start gap-2 rounded-lg bg-emerald-50 px-4 py-3 text-emerald-800">
          <Check className="mt-0.5 h-4 w-4 flex-none" />
          Điểm chuỗi đã có vẫn được giữ nguyên.
        </div>
      </div>
    </section>
  )
}

// ---------- Ví dụ ----------

function Example() {
  const weekPts = [1, 2, 3, 4].map((n) => streakPoints(SCORE.cleanWeeks, n))
  const weekSum = weekPts.reduce((a, b) => a + b, 0)
  const monthPts = SCORE.cleanMonths[0]
  const [minus, plus] = [10, 8]
  const total = SCORE.base + weekSum + monthPts - minus + plus
  const rows: { label: React.ReactNode; pts: number; base?: boolean }[] = [
    { label: 'Điểm khởi đầu', pts: SCORE.base, base: true },
    { label: <>Tháng 1: sạch cả 4 tuần <span className="text-gray-400">({weekPts.join(' + ')})</span></>, pts: weekSum },
    { label: 'Tháng 1: sạch cả tháng', pts: monthPts },
    { label: 'Tháng 2: bị trừ do có lỗi', pts: -minus },
    { label: 'Tháng 2: được cộng do phát hiện lỗi team khác', pts: plus },
  ]
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center gap-2.5">
        <NumBadge n={9} tone="blue" />
        <h2 className="text-base font-bold">Ví dụ cách tính</h2>
      </div>
      <div className="mx-auto max-w-[640px] rounded-lg border border-dashed border-gray-300 bg-gray-50/60 px-6 py-4">
        <ul className="divide-y divide-dashed divide-gray-200 text-[14px]">
          {rows.map((r, i) => (
            <li key={i} className="flex items-center justify-between gap-4 py-2.5">
              <span className="text-gray-700">{r.label}</span>
              <span className={`font-bold ${r.base ? 'text-gray-900' : r.pts < 0 ? 'text-red-600' : 'text-emerald-700'}`}>
                {r.base ? r.pts : r.pts < 0 ? `−${-r.pts}` : `+${r.pts}`}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex items-center justify-between border-t-2 border-gray-800 pt-3">
          <span className="font-bold">Tổng điểm team</span>
          <span className="rounded-lg bg-brand px-3 py-1 text-xl font-black text-white">{total} điểm</span>
        </div>
      </div>
    </section>
  )
}
