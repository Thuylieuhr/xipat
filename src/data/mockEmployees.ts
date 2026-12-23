// Dữ liệu giả lập — thay bằng API thật khi tích hợp backend.
// Tên team là thật; tên người là GIẢ vì link demo ai cũng mở được — không đưa tên thật vào đây.

export type Role = 'employee' | 'hr'
export type Employee = { id: string; name: string; position: string; team: string; role: Role }

export const ROLE_LABEL: Record<Role, string> = { employee: 'Nhân viên', hr: 'HR' }

export const TEAMS = [
  'Team PremiUs',
  'Team Destify',
  'Team Blockify + Hạ tầng',
  'Team Returns + Trakow',
  'Team HE',
  'Team Marketing',
  'Team Consentik',
  'Team Pareto',
  'Team Tagfly + Trustify',
  'Team Quotesnap',
  'Team HR',
]

export const employees: Employee[] = [
  { id: 'e1', name: 'Võ Thị Thuý Liễu', position: 'Chuyên viên', team: 'Team HR', role: 'hr' },
  { id: 'e2', name: 'Nguyễn Văn An', position: 'Developer', team: 'Team PremiUs', role: 'employee' },
  { id: 'e3', name: 'Trần Minh Đức', position: 'Developer', team: 'Team Destify', role: 'employee' },
  { id: 'e4', name: 'Lê Thị Hồng', position: 'Tester', team: 'Team Blockify + Hạ tầng', role: 'employee' },
  { id: 'e5', name: 'Phạm Quốc Huy', position: 'Developer', team: 'Team Returns + Trakow', role: 'employee' },
  { id: 'e6', name: 'Đỗ Thu Trang', position: 'Chuyên viên CSKH', team: 'Team HE', role: 'employee' },
  { id: 'e7', name: 'Bùi Hoàng Nam', position: 'Designer', team: 'Team Consentik', role: 'employee' },
  { id: 'e8', name: 'Hoàng Mai Anh', position: 'Content Writer', team: 'Team Marketing', role: 'employee' },
  { id: 'e9', name: 'Vũ Đức Thắng', position: 'Developer', team: 'Team Pareto', role: 'employee' },
  { id: 'e10', name: 'Ngô Thanh Tâm', position: 'Tester', team: 'Team Tagfly + Trustify', role: 'employee' },
  { id: 'e11', name: 'Đặng Gia Bảo', position: 'Tester', team: 'Team Quotesnap', role: 'employee' },
  { id: 'e12', name: 'Lý Phương Thảo', position: 'Chuyên viên CSKH', team: 'Team HE', role: 'employee' },
  { id: 'e13', name: 'Phan Minh Khoa', position: 'Designer', team: 'Team Consentik', role: 'employee' },
  { id: 'e14', name: 'Đinh Hải Yến', position: 'Tester', team: 'Team PremiUs', role: 'employee' },
  { id: 'e15', name: 'Tạ Quốc Việt', position: 'Designer', team: 'Team Destify', role: 'employee' },
  { id: 'e16', name: 'Mai Tuấn Kiệt', position: 'DevOps', team: 'Team Blockify + Hạ tầng', role: 'employee' },
  { id: 'e17', name: 'Cao Ngọc Lan', position: 'Tester', team: 'Team Returns + Trakow', role: 'employee' },
  { id: 'e18', name: 'Hồ Khánh Linh', position: 'Marketer', team: 'Team Marketing', role: 'employee' },
  { id: 'e19', name: 'Lương Thế Vinh', position: 'Tester', team: 'Team Pareto', role: 'employee' },
  { id: 'e20', name: 'Trịnh Bảo Châu', position: 'Designer', team: 'Team Tagfly + Trustify', role: 'employee' },
  { id: 'e21', name: 'Dương Nhật Minh', position: 'Developer', team: 'Team Quotesnap', role: 'employee' },
  { id: 'hr1', name: 'Trần Thu Hà', position: 'Trưởng phòng', team: 'Team HR', role: 'hr' },
]

export const employeeById = (id: string) => employees.find((e) => e.id === id)
