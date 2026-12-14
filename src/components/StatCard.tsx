import type { LucideIcon } from 'lucide-react'

type Props = { label: string; value: number | string; icon: LucideIcon; iconClass: string }

export default function StatCard({ label, value, icon: Icon, iconClass }: Props) {
  return (
    <div className="relative h-[98px] rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
      <div className="text-sm text-gray-600">{label}</div>
      <div className="mt-1.5 text-2xl font-bold">{value}</div>
      <div className="absolute right-5 top-5 grid h-10 w-10 place-items-center rounded-lg bg-gray-100">
        <Icon className={`h-5 w-5 ${iconClass}`} />
      </div>
    </div>
  )
}
