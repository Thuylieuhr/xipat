// Dữ liệu giả lập 5S — thay bằng API thật khi tích hợp backend
import { employeeById, TEAMS } from './mockEmployees'

/** Lỗi cụ thể trong 1 hạng mục. minus: điểm trừ team vi phạm, plus: điểm cộng team phát hiện */
export type ViolationError = { id: string; name: string; minus: number; plus: number }
export type ViolationItem = {
  id: number
  name: string
  group: 'A' | 'B'
  standards: string[]
  errors: ViolationError[]
}

// Bảng tiêu chí chấm điểm — sửa nội dung lỗi và số điểm ở đây
export const VIOLATION_GROUPS: { key: 'A' | 'B'; title: string; items: ViolationItem[] }[] = [
  {
    key: 'A',
    title: 'Phần A: Khu vực bàn làm việc cá nhân',
    items: [
      {
        id: 1, name: 'Bảo mật vật lý', group: 'A',
        standards: [
          'Bắt buộc khoá màn hình (Win+L / Cmd+Ctrl+Q) khi rời khỏi vị trí làm việc.',
          'Đẩy ghế sát gầm bàn cuối ngày trước khi ra về; không bắt lỗi khi chỉ đi lại ngắn trong giờ.',
        ],
        errors: [
          { id: '1a', name: 'Rời chỗ không khoá màn hình', minus: 5, plus: 2 },
          { id: '1b', name: 'Không đẩy ghế trước khi ra về', minus: 2, plus: 1 },
        ],
      },
      {
        id: 2, name: 'Quản lý Dây cáp & Thiết bị', group: 'A',
        standards: ['Không để dây cáp rối vắt ngang mặt bàn; bó gọn bằng dây thít/ống luồn.'],
        errors: [{ id: '2a', name: 'Dây cáp không gọn gàng', minus: 2, plus: 1 }],
      },
      {
        id: 3, name: 'Đồ ăn & Thức uống', group: 'A',
        standards: [
          'Không để ly nhựa, hộp đồ ăn thừa qua đêm; bàn không dính vết bẩn đồ ăn.',
          'Dọn trước khi rời văn phòng cuối ngày (linh hoạt cho nhân sự OT).',
        ],
        errors: [{ id: '3a', name: 'Để đồ ăn/uống thừa qua đêm, bàn dính vết bẩn', minus: 5, plus: 2 }],
      },
      {
        id: 4, name: 'Không gian gầm bàn', group: 'A',
        standards: ['Tối đa 3 món đồ dưới gầm bàn; đồ gom vào 1 hộp/khay/túi tính là 1 món.'],
        errors: [{ id: '4a', name: 'Quá 3 món đồ dưới gầm bàn', minus: 3, plus: 1 }],
      },
      {
        id: 5, name: 'Vật dụng cá nhân & Decor', group: 'A',
        standards: [
          'Trang trí gọn trong phạm vi bàn mình, không lấn sang người ngồi cạnh.',
          'Khuyến khích tối đa 3 món đồ trang trí hoặc vật dụng thường dùng trên mặt bàn.',
          'Không để đồ cá nhân vào khu vực chậu cây cảnh (không gian chung).',
        ],
        errors: [
          { id: '5a', name: 'Bàn làm việc không gọn gàng', minus: 3, plus: 1 },
          { id: '5b', name: 'Để đồ cá nhân ở khu vực chung', minus: 5, plus: 2 },
        ],
      },
    ],
  },
  {
    key: 'B',
    title: 'Phần B: Khu vực chung (Pantry, phòng họp, lobby)',
    items: [
      {
        id: 6, name: 'Giày dép & Thảm chung', group: 'B',
        standards: [
          'Giày cá nhân để trên tủ giày tại hành lang, không vương vãi.',
          'Dép công ty phân loại theo tầng, để gọn trên giá cạnh cửa ra vào.',
          'Không đi dép cá nhân từ ngoài vào thảm làm việc.',
        ],
        errors: [
          { id: '6a', name: 'Giày cá nhân để sai chỗ', minus: 5, plus: 2 },
          { id: '6b', name: 'Dép công ty để lộn xộn / đi dép vào thảm làm việc', minus: 20, plus: 10 },
        ],
      },
      {
        id: 7, name: 'Văn hoá Tủ lạnh chung', group: 'B',
        standards: [
          '16:45 thứ Sáu hằng tuần, team được phân công dọn sạch tủ lạnh; đồ ăn không mang về sẽ bị bỏ.',
          'Đồ ăn để từ 3 ngày trở lên sẽ bị bỏ.',
        ],
        errors: [{ id: '7a', name: 'Tủ lạnh không được vệ sinh sạch', minus: 5, plus: 2 }],
      },
      {
        id: 8, name: 'Xử lý rác thải / Đồ ăn vặt', group: 'B',
        standards: ['Vứt vỏ rác đúng nơi quy định.'],
        errors: [{ id: '8a', name: 'Vứt rác không đúng nơi quy định', minus: 10, plus: 5 }],
      },
      {
        id: 9, name: 'Pantry & Lò vi sóng', group: 'B',
        standards: [
          'Tự lau vết dầu mỡ sau khi quay cơm; xịt cồn/lau mặt bàn sau khi dùng bữa.',
          'Vệ sinh khu vực máy pha cafe sau khi sử dụng.',
        ],
        errors: [{ id: '9a', name: 'Làm bẩn khu pantry không vệ sinh', minus: 5, plus: 2 }],
      },
      {
        id: 10, name: 'Văn hoá Phòng họp', group: 'B',
        standards: [
          'Xoá sạch bảng trắng, tắt tivi sau khi họp.',
          'Cuộn gọn cáp HDMI/Type-C để lên mặt bàn; đẩy ghế ngay ngắn trước khi rời đi.',
          'Trừ điểm team đặt/sử dụng phòng họp ca trước đó.',
        ],
        errors: [{ id: '10a', name: 'Không chấp hành nội quy phòng họp', minus: 10, plus: 5 }],
      },
      {
        id: 11, name: 'Khu vực bồn rửa chung (Ngoại vi)', group: 'B',
        standards: [
          'Rửa xong phải cất nước rửa bát, giẻ/mút xuống giỏ dưới gầm bồn.',
          'Không để đồ dùng vệ sinh vương vãi trên mặt bàn đá bồn rửa.',
        ],
        errors: [{ id: '11a', name: 'Để đồ rửa bát vương vãi ở bồn rửa chung', minus: 10, plus: 5 }],
      },
    ],
  },
]

export const VIOLATION_ITEMS = VIOLATION_GROUPS.flatMap((g) => g.items)
export const violationItemById = (id: number) => VIOLATION_ITEMS.find((i) => i.id === id)!

const ERRORS = new Map(VIOLATION_ITEMS.flatMap((item) => item.errors.map((e) => [e.id, { ...e, item }] as const)))
/** Lỗi cụ thể kèm hạng mục chứa nó */
export const violationErrorById = (id: string) => ERRORS.get(id)!

export type Evidence = { id: string; type: 'image' | 'video'; url: string; name: string }
// overturned: đã xác nhận nhưng bị huỷ do khiếu nại được chấp nhận
export type ReportStatus = 'pending' | 'confirmed' | 'rejected' | 'overturned'

export type Appeal = {
  byId: string
  reason: string
  createdAt: string
  status: 'pending' | 'accepted' | 'rejected'
  resolvedBy?: string
  resolvedAt?: string
  response?: string // phản hồi của HR
  errorIds?: string[] // các lỗi bị trừ điểm tại lúc khiếu nại (bỏ lỗi trùng); trống = mọi lỗi trong báo cáo
}

export type ViolationReport = {
  id: string
  reporterId: string
  violatorId?: string // bỏ trống = không rõ ai, lỗi tính chung cho team
  team: string // team vi phạm tại thời điểm báo
  errorIds: string[]
  evidence: Evidence[]
  note?: string
  occurredAt: string // ISO, lúc vi phạm: điểm, chuỗi và tái phạm tính theo mốc này
  createdAt: string // ISO, lúc gửi báo cáo
  status: ReportStatus
  reviewedBy?: string
  reviewedAt?: string
  rejectReason?: string
  appeal?: Appeal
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

type Seed = [reporter: string, target: string, errors: string[], when: string, status: ReportStatus, extra?: Partial<ViolationReport>]

// target: id nhân sự, hoặc tên team nếu không rõ ai vi phạm
const SEED: Seed[] = [
  // Lỗi của e13 đã được HR xác nhận (e1 không bao giờ mắc lỗi)
  ['e2', 'e13', ['1a'], ago(0, 3), 'confirmed'], // còn hạn khiếu nại
  ['e4', 'e13', ['3a', '4a'], ago(5), 'confirmed', { note: 'Cốc trà sữa để qua đêm trên bàn, gầm bàn nhiều thùng carton.' }],
  ['e6', 'e13', ['8a'], ago(12), 'confirmed'],
  ['e3', 'e13', ['6a', '7a'], ago(20), 'confirmed'],
  ['e8', 'e13', ['2a'], ago(45), 'confirmed'],
  ['e5', 'e13', ['9a'], ago(80), 'confirmed'],
  ['e9', 'e13', ['5a', '10a'], ago(150), 'confirmed'],
  ['e2', 'e13', ['11a'], ago(400), 'confirmed'],
  // Đang chờ duyệt — e13 chưa thấy
  ['e11', 'e13', ['7a'], ago(0, 1), 'pending'],
  // Không rõ ai vi phạm → tính cho team
  ['e6', 'Team Consentik', ['10a'], ago(0, 6), 'confirmed', { note: 'Phòng họp tầng 3: bảng chưa xoá, tivi còn bật.' }],
  ['e10', 'Team Marketing', ['6b'], ago(0, 2), 'pending', { note: 'Dép công ty để lộn xộn ngoài giá.' }],
  // Báo cáo do e1 gửi
  ['e1', 'e5', ['9a'], ago(3), 'confirmed'],
  ['e1', 'e7', ['4a', '5a'], ago(1), 'pending', { note: 'Gầm bàn để vali và nhiều đồ cá nhân.' }],
  ['e1', 'e3', ['10a'], ago(10), 'rejected', { rejectReason: 'Ảnh không xác định được người vi phạm.' }],
  // Đang khiếu nại
  ['e8', 'e5', ['1b'], ago(0, 20), 'confirmed', {
    appeal: { byId: 'e5', reason: 'Lúc đó mình chỉ đi lấy nước, chưa ra về.', createdAt: ago(0, 4), status: 'pending' },
  }],
  // Báo trùng với lỗi 1a của e13 ở trên, chờ HR duyệt
  ['e12', 'e13', ['1a'], ago(0, 2), 'pending', { occurredAt: ago(0, 3) }],
  // Báo cáo khác
  ['e4', 'e6', ['3a'], ago(0, 5), 'pending'],
  ['e8', 'e2', ['1a', '2a'], ago(2), 'pending', { occurredAt: ago(3) }], // báo sau 1 ngày
  ['e9', 'e10', ['6a'], ago(6), 'confirmed'],
]

// Sinh thêm lỗi đã xác nhận rải trong 1 năm để màn Báo cáo thống kê và Điểm team có số liệu.
// Dùng PRNG cố định để lần tải nào cũng ra cùng một bộ dữ liệu.
function generated(): Seed[] {
  let x = 20261214
  const rand = () => (x = (x * 48271) % 2147483647) / 2147483647
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)]
  // Lặp lại phần tử để tạo "lỗi thường gặp" / "người hay vi phạm"
  const violators = [
    'e2', 'e2', 'e3', 'e3', 'e3', 'e4', 'e5', 'e5', 'e6', 'e7', 'e8', 'e9', 'e10', 'e11', 'e11', 'e12',
    'e14', 'e15', 'e16', 'e17', 'e18', 'e19', 'e20', 'e21',
  ]
  const errors = ['3a', '3a', '3a', '3a', '8a', '8a', '4a', '4a', '4a', '7a', '1a', '1a', '1b', '1b', '2a', '2a', '5a', '5a', '5b', '6a', '6b', '9a', '9a', '10a', '11a']
  const sharedErrors = ['6b', '7a', '9a', '10a', '10a', '11a'] // khu vực chung: hay không rõ ai
  const reporters = ['e2', 'e3', 'e4', 'e5', 'e6', 'e7', 'e8', 'e9', 'e10', 'e11', 'e12', 'e14', 'e16', 'e18', 'e20', 'hr1']
  return Array.from({ length: 140 }, () => {
    const teamOnly = rand() < 0.15
    const target = teamOnly ? pick(TEAMS) : pick(violators)
    let reporter = pick(reporters)
    if (reporter === target) reporter = 'e1'
    const pool = teamOnly ? sharedErrors : errors
    const ids = [...new Set(rand() < 0.2 ? [pick(pool), pick(pool)] : [pick(pool)])]
    return [reporter, target, ids, ago(Math.floor(rand() * 365), Math.floor(rand() * 9)), 'confirmed'] as Seed
  })
}

const COLORS = ['#0f2a5c', '#047857', '#b45309', '#7c3aed', '#be123c', '#0e7490']

export const seedReports: ViolationReport[] = [...SEED, ...generated()].map(([reporterId, target, errorIds, createdAt, status, extra], i) => {
  const violator = employeeById(target)
  const reviewed = status !== 'pending'
  const reviewedAt = new Date(new Date(createdAt).getTime() + 2 * 3600_000)
  return {
    id: nextId('r'),
    reporterId,
    violatorId: violator?.id,
    team: violator?.team ?? target,
    errorIds,
    evidence: Array.from({ length: (i % 2) + 1 }, (_, k) => placeholder(`Ảnh minh hoạ ${k + 1}`, COLORS[(i + k) % COLORS.length])),
    occurredAt: createdAt,
    createdAt,
    status,
    ...(reviewed && { reviewedBy: 'hr1', reviewedAt: (reviewedAt > new Date() ? new Date() : reviewedAt).toISOString() }),
    ...extra,
  }
})
