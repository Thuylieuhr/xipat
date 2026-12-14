import { createStore } from './createStore'
import { seedReports, type Evidence, type ViolationReport } from '@/data/mock5S'
import { employeeById } from '@/data/mockEmployees'

// Giả lập API 5S. Dữ liệu chỉ nằm trong bộ nhớ: tải lại trang sẽ về dữ liệu mẫu.
const store = createStore<ViolationReport[]>(seedReports)

export const useReports = store.useState

export function submitReport(input: {
  reporterId: string
  violatorId: string
  itemIds: number[]
  evidence: Evidence[]
  note?: string
}) {
  const report: ViolationReport = {
    ...input,
    id: crypto.randomUUID(),
    team: employeeById(input.violatorId)!.team,
    createdAt: new Date().toISOString(),
    status: 'pending',
  }
  store.setState((rs) => [report, ...rs])
}

function review(id: string, hrId: string, patch: Partial<ViolationReport>) {
  store.setState((rs) =>
    rs.map((r) =>
      r.id === id && r.status === 'pending'
        ? { ...r, ...patch, reviewedBy: hrId, reviewedAt: new Date().toISOString() }
        : r,
    ),
  )
}

export const confirmReport = (id: string, hrId: string) => review(id, hrId, { status: 'confirmed' })

export const rejectReport = (id: string, hrId: string, reason: string) =>
  review(id, hrId, { status: 'rejected', rejectReason: reason })
