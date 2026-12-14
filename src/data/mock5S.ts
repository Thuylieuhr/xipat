// Dữ liệu giả lập 5S — thay bằng API thật khi tích hợp backend

export type ViolationItem = { id: number; name: string; group: 'A' | 'B' }

export const VIOLATION_GROUPS: { key: 'A' | 'B'; title: string; items: ViolationItem[] }[] = [
  {
    key: 'A',
    title: 'Phần A: Khu vực cá nhân',
    items: [
      { id: 1, name: 'Bảo mật vật lý', group: 'A' },
      { id: 2, name: 'Quản lý Dây cáp & Thiết bị', group: 'A' },
      { id: 3, name: 'Đồ ăn & Thức uống', group: 'A' },
      { id: 4, name: 'Không gian gầm bàn', group: 'A' },
      { id: 5, name: 'Vật dụng cá nhân & Decor', group: 'A' },
    ],
  },
  {
    key: 'B',
    title: 'Phần B: Khu vực chung (Pantry, phòng họp…)',
    items: [
      { id: 6, name: 'Giày dép & Thảm chung', group: 'B' },
      { id: 7, name: 'Văn hoá Tủ lạnh chung', group: 'B' },
      { id: 8, name: 'Xử lý rác thải / Đồ ăn vặt', group: 'B' },
      { id: 9, name: 'Pantry & Lò vi sóng', group: 'B' },
      { id: 10, name: 'Văn hoá Phòng họp', group: 'B' },
      { id: 11, name: 'Khu vực bồn rửa chung (Ngoại vi)', group: 'B' },
    ],
  },
]

export const VIOLATION_ITEMS = VIOLATION_GROUPS.flatMap((g) => g.items)
export const violationItemById = (id: number) => VIOLATION_ITEMS.find((i) => i.id === id)!

export type Evidence = { id: string; type: 'image' | 'video'; url: string; name: string }
export type ReportStatus = 'pending' | 'confirmed' | 'rejected'

export type ViolationReport = {
  id: string
  reporterId: string
  violatorId: string
  team: string // team của người vi phạm tại thời điểm báo
  itemIds: number[]
  evidence: Evidence[]
  note?: string
  createdAt: string // ISO
  status: ReportStatus
  reviewedBy?: string
  reviewedAt?: string
  rejectReason?: string
}

// ---- Seed ----

let seq = 0
const nextId = (p: string) => `${p}${++seq}`

function ago(days: number, hours = 0) {
  const d = new Date()
  d.setDate(d.getDate() - days)
  d.setHours(d.getHours() - hours)
  return d.toISOString()
}

function placeholder(label: string, color: string): Evidence {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='640' height='480'><rect width='100%' height='100%' fill='${color}'/><text x='50%' y='50%' fill='white' font-family='sans-serif' font-size='30' text-anchor='middle' dominant-baseline='middle'>${label}</text></svg>`
  return {
    id: nextId('ev'),
    type: 'image',
    name: `${label}.svg`,
    url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
  }
}

type Seed = [reporter: string, violator: string, team: string, items: number[], when: string, status: ReportStatus, extra?: Partial<ViolationReport>]

const SEED: Seed[] = [
  // Lỗi của e13 đã được HR xác nhận (e1 — Liễu — không bao giờ mắc lỗi)
  ['e2', 'e13', 'Team Design', [1], ago(0, 3), 'confirmed'],
  ['e4', 'e13', 'Team Design', [3, 4], ago(5), 'confirmed', { note: 'Cốc trà sữa để qua đêm trên bàn, gầm bàn nhiều thùng carton.' }],
  ['e6', 'e13', 'Team Design', [8], ago(12), 'confirmed'],
  ['e3', 'e13', 'Team Design', [6, 7], ago(20), 'confirmed'],
  ['e8', 'e13', 'Team Design', [2], ago(45), 'confirmed'],
  ['e5', 'e13', 'Team Design', [9], ago(80), 'confirmed'],
  ['e9', 'e13', 'Team Design', [5, 10], ago(150), 'confirmed'],
  ['e2', 'e13', 'Team Design', [11], ago(400), 'confirmed'],
  // Đang chờ duyệt — e13 chưa thấy
  ['e11', 'e13', 'Team Design', [7], ago(0, 1), 'pending'],
  // Báo cáo do e1 gửi
  ['e1', 'e5', 'Team Sales', [9], ago(3), 'confirmed'],
  ['e1', 'e7', 'Team Design', [4, 5], ago(1), 'pending', { note: 'Gầm bàn để vali và nhiều đồ cá nhân.' }],
  ['e1', 'e3', 'Team Dev', [10], ago(10), 'rejected', { rejectReason: 'Ảnh không xác định được người vi phạm.' }],
  // Báo cáo khác
  ['e4', 'e6', 'Team Support', [3], ago(0, 5), 'pending'],
  ['e8', 'e2', 'Team Dev', [1, 2], ago(2), 'pending'],
  ['e9', 'e10', 'Team Legal', [6], ago(6), 'confirmed'],
]

// Sinh thêm ~90 lỗi đã xác nhận rải trong 1 năm để màn Báo cáo thống kê có số liệu.
// Dùng PRNG cố định để lần tải nào cũng ra cùng một bộ dữ liệu.
function generated(): Seed[] {
  let x = 20261214
  const rand = () => (x = (x * 48271) % 2147483647) / 2147483647
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)]
  // Lặp lại phần tử để tạo "lỗi thường gặp" / "người hay vi phạm"
  const violators: [string, string][] = [
    ['e2', 'Team Dev'], ['e2', 'Team Dev'], ['e3', 'Team Dev'], ['e3', 'Team Dev'], ['e3', 'Team Dev'],
    ['e4', 'Team QA'], ['e11', 'Team QA'], ['e11', 'Team QA'], ['e5', 'Team Sales'], ['e5', 'Team Sales'],
    ['e6', 'Team Support'], ['e12', 'Team Support'], ['e7', 'Team Design'], ['e8', 'Team Content'],
    ['e9', 'Team Finance'], ['e10', 'Team Legal'],
  ]
  const items = [3, 3, 3, 3, 8, 8, 8, 4, 4, 7, 7, 1, 2, 2, 5, 6, 9, 9, 10, 11]
  const reporters = ['e2', 'e3', 'e4', 'e5', 'e6', 'e7', 'e8', 'e9', 'e10', 'e11', 'e12']
  return Array.from({ length: 90 }, () => {
    const [violator, team] = pick(violators)
    let reporter = pick(reporters)
    if (reporter === violator) reporter = 'e1'
    const first = pick(items)
    const second = rand() < 0.3 ? pick(items) : first
    const ids = [...new Set([first, second])].sort((a, b) => a - b)
    return [reporter, violator, team, ids, ago(Math.floor(rand() * 365), Math.floor(rand() * 9)), 'confirmed'] as Seed
  })
}

const COLORS = ['#0f2a5c', '#047857', '#b45309', '#7c3aed', '#be123c', '#0e7490']

export const seedReports: ViolationReport[] = [...SEED, ...generated()].map(([reporterId, violatorId, team, itemIds, createdAt, status, extra], i) => {
  const reviewed = status !== 'pending'
  const reviewedAt = new Date(new Date(createdAt).getTime() + 2 * 3600_000)
  return {
    id: nextId('r'),
    reporterId,
    violatorId,
    team,
    itemIds,
    evidence: Array.from({ length: (i % 2) + 1 }, (_, k) => placeholder(`Ảnh minh hoạ ${k + 1}`, COLORS[(i + k) % COLORS.length])),
    createdAt,
    status,
    ...(reviewed && { reviewedBy: 'hr1', reviewedAt: (reviewedAt > new Date() ? new Date() : reviewedAt).toISOString() }),
    ...extra,
  }
})
