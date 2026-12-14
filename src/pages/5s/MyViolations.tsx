import { useState } from 'react'
import { TriangleAlert, User, Users } from 'lucide-react'
import StatCard from '@/components/StatCard'
import { VIOLATION_GROUPS, violationItemById } from '@/data/mock5S'
import { useReports } from '@/store/fiveS'
import { useCurrentUser } from '@/store/session'
import { fmtDateTime, getPeriod, inPeriod, type PeriodType } from '@/lib/date'
import { Card, EvidenceGallery, ItemChips, PeriodPicker } from './components'

export default function MyViolations() {
  const me = useCurrentUser()
  const reports = useReports()
  const [type, setType] = useState<PeriodType>('month')
  const [offset, setOffset] = useState(0)
  const period = getPeriod(type, offset)

  // Chỉ lỗi đã được HR xác nhận mới tính cho người vi phạm
  const mine = reports
    .filter((r) => r.violatorId === me.id && r.status === 'confirmed' && inPeriod(r.createdAt, period))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  const countByItem = new Map<number, number>()
  mine.forEach((r) => r.itemIds.forEach((id) => countByItem.set(id, (countByItem.get(id) ?? 0) + 1)))
  const totalErrors = mine.reduce((n, r) => n + r.itemIds.length, 0)
  const groupCount = (g: 'A' | 'B') =>
    [...countByItem].filter(([id]) => violationItemById(id).group === g).reduce((n, [, c]) => n + c, 0)
  const maxCount = Math.max(1, ...countByItem.values())

  return (
    <div>
      <div className="mb-6 mt-1.5 flex flex-wrap items-center gap-4">
        <h1 className="text-xl font-bold">Lỗi 5S của tôi</h1>

        <PeriodPicker
          className="ml-auto"
          types={['week', 'month', 'year']}
          type={type}
          offset={offset}
          label={period.label}
          onChange={(t, o) => {
            setType(t)
            setOffset(o)
          }}
        />
      </div>

      <section className="grid grid-cols-3 gap-4">
        <StatCard label="Tổng số lỗi" value={totalErrors} icon={TriangleAlert} iconClass="text-red-600" />
        <StatCard label="Khu vực cá nhân" value={groupCount('A')} icon={User} iconClass="text-blue-600" />
        <StatCard label="Khu vực chung" value={groupCount('B')} icon={Users} iconClass="text-violet-600" />
      </section>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)_360px] gap-6">
        <Card title="Chi tiết lỗi">
          {mine.length === 0 ? (
            <p className="px-6 py-12 text-center text-gray-500">Bạn không có lỗi nào trong kỳ này 🎉</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {mine.map((r) => (
                <li key={r.id} className="flex gap-6 px-6 py-4">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="text-xs text-gray-500">
                      Ghi nhận lúc {fmtDateTime(r.createdAt)}
                      {r.reviewedAt && <> · HR xác nhận {fmtDateTime(r.reviewedAt)}</>}
                    </div>
                    <ItemChips ids={r.itemIds} />
                    {r.note && <p className="text-sm text-gray-700">{r.note}</p>}
                  </div>
                  <EvidenceGallery items={r.evidence} size={64} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Theo hạng mục" className="self-start">
          <div className="space-y-4 px-6 py-4">
            {VIOLATION_GROUPS.map((g) => (
              <div key={g.key}>
                <div className="mb-2 text-xs font-semibold uppercase text-gray-500">{g.title}</div>
                <ul className="space-y-2">
                  {g.items.map((it) => {
                    const c = countByItem.get(it.id) ?? 0
                    return (
                      <li key={it.id} className="text-[13px]">
                        <div className="flex justify-between gap-2">
                          <span className={c ? 'text-gray-900' : 'text-gray-400'}>
                            {it.id}. {it.name}
                          </span>
                          <span className={c ? 'font-semibold text-red-600' : 'text-gray-400'}>{c}</span>
                        </div>
                        <div className="mt-1 h-1.5 rounded-full bg-gray-100">
                          <div
                            className={`h-full rounded-full ${g.key === 'A' ? 'bg-blue-500' : 'bg-violet-500'}`}
                            style={{ width: `${(c / maxCount) * 100}%` }}
                          />
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
