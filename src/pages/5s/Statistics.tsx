import { Fragment, useState } from 'react'
import { ChevronDown, Clock, TriangleAlert, Users, UsersRound } from 'lucide-react'
import Modal from '@/components/Modal'
import StatCard from '@/components/StatCard'
import { employeeById, TEAMS } from '@/data/mockEmployees'
import { VIOLATION_ITEMS, violationErrorById, violationItemById, type ViolationReport } from '@/data/mock5S'
import { useReports } from '@/store/fiveS'
import { countedErrors } from '@/lib/score'
import { fmtDateTime, getPeriod, inPeriod, type PeriodType } from '@/lib/date'
import { Card, EvidenceGallery, HrOnly, ErrorChips, PeriodPicker } from './components'

// ===== Tuỳ chỉnh bố cục & biểu đồ — chỉnh ở đây =====
const CONFIG = {
  /** Tỉ lệ 2 cột hàng trên: [Theo team | Tỉ lệ theo khu vực] (cú pháp grid-template-columns) */
  topRowColumns: '3fr 2fr',
  /** Chiều cao vùng biểu đồ cột (px) */
  chartHeight: 260,
  /** Cột cao nhất chiếm bao nhiêu % chiều cao vùng biểu đồ (phần còn lại để ghi số) */
  barMaxHeightPct: 78,
  /** Độ rộng tối đa 1 cột (px) */
  barMaxWidth: 56,
  /** Số nhân sự hiển thị mặc định trong bảng (0 = tất cả) */
  topEmployees: 10,
  colors: { team: '#0f2a5c', A: '#3b82f6', B: '#8b5cf6' },
}
// =====================================================

const PERIOD_TYPES: PeriodType[] = ['week', 'month', 'quarter', 'year']

/** Hạng mục của từng lỗi trong báo cáo (1 hạng mục có thể lặp lại nếu mắc nhiều lỗi) */
const itemsOf = (r: ViolationReport) => r.errorIds.map((id) => violationErrorById(id).item.id)

type Col = { key: string; label: string; value: number; color: string }
/** Cột đang được bấm xem chi tiết */
type Drill = { kind: 'team' | 'item'; key: string; label: string }

export default function Statistics() {
  return (
    <HrOnly>
      <StatisticsView />
    </HrOnly>
  )
}

function StatisticsView() {
  const reports = useReports()
  const [type, setType] = useState<PeriodType>('month')
  const [offset, setOffset] = useState(0)
  const [team, setTeam] = useState('')
  const [showAll, setShowAll] = useState(false)
  const [drill, setDrill] = useState<Drill | null>(null)
  const period = getPeriod(type, offset)

  const inScope = (r: ViolationReport) => inPeriod(r.occurredAt, period) && (!team || r.team === team)
  const confirmed = reports
    .filter((r) => r.status === 'confirmed' && inScope(r))
    .map((r) => ({ ...r, errorIds: countedErrors(r, reports) })) // lỗi báo trùng chỉ đếm 1 lần
    .filter((r) => r.errorIds.length > 0)
  const pending = reports.filter((r) => r.status === 'pending' && inScope(r)).length

  // Đơn vị đếm: 1 lỗi cụ thể được tích trong 1 báo cáo đã xác nhận = 1 lỗi
  const total = confirmed.reduce((n, r) => n + r.errorIds.length, 0)
  const tally = <K,>(key: (r: ViolationReport, itemId: number) => K) => {
    const m = new Map<K, number>()
    confirmed.forEach((r) => itemsOf(r).forEach((id) => m.set(key(r, id), (m.get(key(r, id)) ?? 0) + 1)))
    return m
  }

  const byTeam: Col[] = [...tally((r) => r.team)]
    .map(([t, v]) => ({ key: t, label: t.replace(/^Team /, ''), value: v, color: CONFIG.colors.team }))
    .sort((a, b) => b.value - a.value)

  const itemCount = tally((_, id) => id)
  const byItem: Col[] = VIOLATION_ITEMS.map((it) => ({
    key: String(it.id),
    label: it.name,
    value: itemCount.get(it.id) ?? 0,
    color: CONFIG.colors[it.group],
  })).sort((a, b) => b.value - a.value)

  const groupA = [...itemCount].filter(([id]) => violationItemById(id).group === 'A').reduce((n, [, v]) => n + v, 0)

  // Lỗi không rõ người chỉ tính cho team, không vào bảng nhân sự
  const byEmployee = [...tally((r) => r.violatorId)]
    .flatMap(([id, n]) => (id ? [[id, n] as const] : []))
    .map(([id, errors]) => {
      const mine = confirmed.filter((r) => r.violatorId === id)
      const items = new Map<number, number>()
      mine.forEach((r) => itemsOf(r).forEach((i) => items.set(i, (items.get(i) ?? 0) + 1)))
      const [topItem] = [...items].sort((a, b) => b[1] - a[1])[0]
      return { emp: employeeById(id)!, team: mine[0].team, times: mine.length, errors, topItem }
    })
    .sort((a, b) => b.errors - a.errors || b.times - a.times)
  const employeeRows = showAll || !CONFIG.topEmployees ? byEmployee : byEmployee.slice(0, CONFIG.topEmployees)

  const pct = (v: number) => (total ? Math.round((v / total) * 1000) / 10 : 0)

  return (
    <div>
      <div className="mb-6 mt-1.5 flex flex-wrap items-center gap-4">
        <h1 className="text-xl font-bold">Báo cáo thống kê 5S</h1>
        <select
          value={team}
          onChange={(e) => setTeam(e.target.value)}
          className="rounded-md border md:ml-auto border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand"
        >
          <option value="">Tất cả team</option>
          {TEAMS.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <PeriodPicker
          types={PERIOD_TYPES}
          type={type}
          offset={offset}
          label={period.label}
          onChange={(t, o) => {
            setType(t)
            setOffset(o)
          }}
        />
      </div>

      <section className="grid grid-cols-2 gap-2 md:gap-4 lg:grid-cols-4">
        <StatCard label="Tổng số lỗi" value={total} icon={TriangleAlert} iconClass="text-red-600" />
        <StatCard label="Nhân sự vi phạm" value={byEmployee.length} icon={Users} iconClass="text-brand" />
        <StatCard label="Team có vi phạm" value={byTeam.length} icon={UsersRound} iconClass="text-blue-600" />
        <StatCard label="Báo cáo chờ duyệt" value={pending} icon={Clock} iconClass="text-amber-600" />
      </section>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:[grid-template-columns:var(--cols)]" style={{ '--cols': CONFIG.topRowColumns } as React.CSSProperties}>
        <Card title="Theo team">
          <div className="px-6 py-5">
            <ColumnChart data={byTeam} total={total} onSelect={(c) => setDrill({ kind: 'team', key: c.key, label: c.key })} />
          </div>
        </Card>

        <Card title="Tỉ lệ theo khu vực">
          <div className="space-y-5 px-6 py-5">
            {total === 0 ? (
              <Empty />
            ) : (
              <>
                <div className="flex h-8 overflow-hidden rounded-md">
                  <div style={{ width: `${pct(groupA)}%`, background: CONFIG.colors.A }} />
                  <div style={{ width: `${pct(total - groupA)}%`, background: CONFIG.colors.B }} />
                </div>
                <GroupRow color={CONFIG.colors.A} label="Phần A: Khu vực cá nhân" value={groupA} pct={pct(groupA)} />
                <GroupRow color={CONFIG.colors.B} label="Phần B: Khu vực chung" value={total - groupA} pct={pct(total - groupA)} />
              </>
            )}
          </div>
        </Card>
      </div>

      <Card
        title="Lỗi thường gặp"
        className="mt-6"
        extra={
          <div className="flex gap-4 text-xs text-gray-600">
            <Legend color={CONFIG.colors.A} label="Khu vực cá nhân" />
            <Legend color={CONFIG.colors.B} label="Khu vực chung" />
          </div>
        }
      >
        <div className="px-6 py-5">
          <ColumnChart
            data={byItem}
            total={total}
            onSelect={(c) => setDrill({ kind: 'item', key: c.key, label: `${c.key}. ${c.label}` })}
          />
        </div>
      </Card>

      <Card title="Theo nhân sự" className="mt-6">
        {byEmployee.length === 0 ? (
          <div className="px-6 py-5">
            <Empty />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="w-12 px-6 py-3 font-semibold">#</th>
                  <th className="px-3 py-3 font-semibold">Nhân sự</th>
                  <th className="px-3 py-3 font-semibold">Team</th>
                  <th className="px-3 py-3 text-right font-semibold">Số lần bị báo</th>
                  <th className="px-3 py-3 text-right font-semibold">Số lỗi</th>
                  <th className="w-[22%] px-3 py-3 font-semibold">Tỉ lệ / tổng lỗi</th>
                  <th className="px-6 py-3 font-semibold">Lỗi hay mắc nhất</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {employeeRows.map((row, i) => (
                  <tr key={row.emp.id}>
                    <td className="px-6 py-3 text-gray-500">{i + 1}</td>
                    <td className="px-3 py-3">
                      <div className="font-medium">{row.emp.name}</div>
                      <div className="text-xs text-gray-500">{row.emp.position}</div>
                    </td>
                    <td className="px-3 py-3 text-gray-700">{row.team}</td>
                    <td className="px-3 py-3 text-right">{row.times}</td>
                    <td className="px-3 py-3 text-right font-semibold text-red-600">{row.errors}</td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 rounded-full bg-gray-100">
                          <div className="h-full rounded-full bg-red-500" style={{ width: `${pct(row.errors)}%` }} />
                        </div>
                        <span className="w-12 text-right text-xs text-gray-600">{pct(row.errors)}%</span>
                      </div>
                    </td>
                    <td className="px-6 py-3 text-gray-700">
                      {row.topItem}. {violationItemById(row.topItem).name}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
            {CONFIG.topEmployees > 0 && byEmployee.length > CONFIG.topEmployees && (
              <div className="border-t border-gray-100 px-6 py-3 text-center">
                <button className="text-sm font-medium text-brand hover:underline" onClick={() => setShowAll(!showAll)}>
                  {showAll ? 'Thu gọn' : `Xem tất cả ${byEmployee.length} nhân sự`}
                </button>
              </div>
            )}
          </>
        )}
      </Card>

      {drill && (
        <DrillModal drill={drill} reports={confirmed} periodLabel={period.label} onClose={() => setDrill(null)} />
      )}
    </div>
  )
}

/** Danh sách nhân sự được tính trong 1 cột (1 team hoặc 1 hạng mục lỗi) */
function DrillModal({ drill, reports, periodLabel, onClose }: {
  drill: Drill
  reports: ViolationReport[] // báo cáo đã xác nhận trong kỳ & bộ lọc hiện tại
  periodLabel: string
  onClose: () => void
}) {
  const [expanded, setExpanded] = useState<string | null>(null)

  // Lỗi của 1 báo cáo được tính vào cột này
  const countIn = (r: ViolationReport) =>
    drill.kind === 'team' ? (r.team === drill.key ? r.errorIds.length : 0) : itemsOf(r).filter((id) => id === Number(drill.key)).length

  const relevant = reports.filter((r) => countIn(r) > 0).sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
  const colTotal = relevant.reduce((n, r) => n + countIn(r), 0)

  // Lỗi không rõ người gom thành 1 dòng cho mỗi team
  const who = (r: ViolationReport) => r.violatorId ?? r.team
  const people = [...new Set(relevant.map(who))]
    .map((id) => {
      const rs = relevant.filter((r) => who(r) === id)
      const items = new Map<number, number>()
      rs.forEach((r) => itemsOf(r).forEach((i) => items.set(i, (items.get(i) ?? 0) + 1)))
      return {
        id,
        emp: employeeById(id), // undefined = không rõ người
        team: rs[0].team,
        reports: rs,
        errors: rs.reduce((n, r) => n + countIn(r), 0),
        items: [...items].sort((a, b) => b[1] - a[1]),
      }
    })
    .sort((a, b) => b.errors - a.errors || b.reports.length - a.reports.length)

  return (
    <Modal
      open
      onClose={onClose}
      width={960}
      title={
        <>
          {drill.kind === 'team' ? 'Team' : 'Lỗi'}: {drill.label}
          <span className="ml-2 text-sm font-normal text-gray-500">
            · {periodLabel} · {colTotal} lỗi · {people.filter((p) => p.emp).length} nhân sự
          </span>
        </>
      }
    >
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="bg-gray-50 text-xs uppercase text-gray-500">
          <tr>
            <th className="w-10 px-3 py-2.5 font-semibold">#</th>
            <th className="px-3 py-2.5 font-semibold">Nhân sự</th>
            {drill.kind === 'item' && <th className="px-3 py-2.5 font-semibold">Team</th>}
            <th className="px-3 py-2.5 text-right font-semibold">Số lỗi</th>
            <th className="px-3 py-2.5 text-right font-semibold">Tỉ lệ</th>
            <th className="px-3 py-2.5 font-semibold">{drill.kind === 'team' ? 'Các lỗi đã mắc' : 'Lần gần nhất'}</th>
            <th className="w-10" />
          </tr>
        </thead>
        <tbody>
          {people.map((p, i) => {
            const open = expanded === p.id
            return (
              <Fragment key={p.id}>
                <tr
                  className="cursor-pointer border-t border-gray-100 align-top hover:bg-gray-50"
                  onClick={() => setExpanded(open ? null : p.id)}
                >
                  <td className="px-3 py-3 text-gray-500">{i + 1}</td>
                  <td className="px-3 py-3">
                    <div className={p.emp ? 'font-medium' : 'italic text-gray-500'}>{p.emp?.name ?? 'Không rõ người'}</div>
                    <div className="text-xs text-gray-500">{p.emp?.position ?? 'Tính chung cho team'}</div>
                  </td>
                  {drill.kind === 'item' && <td className="px-3 py-3 text-gray-700">{p.team}</td>}
                  <td className="px-3 py-3 text-right font-semibold text-red-600">{p.errors}</td>
                  <td className="px-3 py-3 text-right text-gray-600">{Math.round((p.errors / colTotal) * 1000) / 10}%</td>
                  <td className="px-3 py-3">
                    {drill.kind === 'team' ? (
                      <div className="flex flex-wrap gap-1.5">
                        {p.items.map(([id, n]) => (
                          <span key={id} className="rounded-md bg-gray-100 px-2 py-0.5 text-xs text-gray-700">
                            {violationItemById(id).name} <b>×{n}</b>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-gray-700">{fmtDateTime(p.reports[0].occurredAt)}</span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-gray-400">
                    <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
                  </td>
                </tr>
                {open && (
                  <tr>
                    <td colSpan={7} className="bg-gray-50/70 px-3 pb-3">
                      <ul className="divide-y divide-gray-200 rounded-md border border-gray-200 bg-white">
                        {p.reports.map((r) => (
                          <li key={r.id} className="flex gap-4 px-4 py-3">
                            <div className="min-w-0 flex-1 space-y-1.5">
                              <div className="text-xs text-gray-500">
                                {fmtDateTime(r.occurredAt)} · Người báo: {employeeById(r.reporterId)?.name}
                              </div>
                              <ErrorChips ids={r.errorIds} />
                              {r.note && <p className="text-gray-700">{r.note}</p>}
                            </div>
                            <EvidenceGallery items={r.evidence} size={56} />
                          </li>
                        ))}
                      </ul>
                    </td>
                  </tr>
                )}
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </Modal>
  )
}

/** Biểu đồ cột: chiều cao theo số lỗi, ghi số + % trên tổng lỗi của kỳ */
function ColumnChart({ data, total, onSelect }: { data: Col[]; total: number; onSelect?: (c: Col) => void }) {
  if (total === 0) return <Empty />
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[640px] lg:min-w-0">
      <div className="flex items-end gap-2 border-b border-gray-200" style={{ height: CONFIG.chartHeight }}>
        {data.map((d) => {
          const p = Math.round((d.value / total) * 1000) / 10
          return (
            <button
              key={d.key}
              type="button"
              disabled={!onSelect || !d.value}
              onClick={() => onSelect?.(d)}
              className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end enabled:cursor-pointer"
              title={`${d.label}: ${d.value} lỗi (${p}%)${d.value ? ' — bấm để xem danh sách' : ''}`}
            >
              <div className="text-xs font-semibold text-gray-900">{d.value}</div>
              <div className="mb-1 text-[11px] text-gray-500">{p}%</div>
              <div
                className="w-full rounded-t transition group-enabled:group-hover:brightness-125"
                style={{
                  height: `${(d.value / max) * CONFIG.barMaxHeightPct}%`,
                  maxWidth: CONFIG.barMaxWidth,
                  background: d.color,
                  opacity: d.value ? 1 : 0.15,
                  minHeight: 2,
                }}
              />
            </button>
          )
        })}
      </div>
      <div className="mt-2 flex gap-2">
        {data.map((d) => (
          <div key={d.key} className="line-clamp-2 min-w-0 flex-1 text-center text-[11px] leading-tight text-gray-600" title={d.label}>
            {d.label}
          </div>
        ))}
      </div>
      </div>
    </div>
  )
}

function GroupRow({ color, label, value, pct }: { color: string; label: string; value: number; pct: number }) {
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="h-3 w-3 flex-none rounded-sm" style={{ background: color }} />
      <span className="flex-1 text-gray-700">{label}</span>
      <span className="font-semibold">{value}</span>
      <span className="w-14 text-right text-gray-500">{pct}%</span>
    </div>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="h-2.5 w-2.5 rounded-sm" style={{ background: color }} />
      {label}
    </span>
  )
}

const Empty = () => <p className="py-10 text-center text-gray-500">Không có lỗi nào trong kỳ này.</p>
