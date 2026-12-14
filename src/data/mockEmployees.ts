// Dữ liệu giả lập — thay bằng API thật khi tích hợp backend

export type Role = 'employee' | 'hr'
export type Employee = { id: string; name: string; position: string; team: string; role: Role }

export const ROLE_LABEL: Record<Role, string> = { employee: 'Nhân viên', hr: 'HR' }

export const employees: Employee[] = [
  { id: 'e1', name: 'Võ Thị Thuý Liễu', position: 'Chuyên viên', team: 'Team HR', role: 'hr' },
  { id: 'e2', name: 'Nguyễn Văn An', position: 'Developer', team: 'Team Dev', role: 'employee' },
  { id: 'e3', name: 'Trần Minh Đức', position: 'Developer', team: 'Team Dev', role: 'employee' },
  { id: 'e4', name: 'Lê Thị Hồng', position: 'Tester', team: 'Team QA', role: 'employee' },
  { id: 'e5', name: 'Phạm Quốc Huy', position: 'Sales', team: 'Team Sales', role: 'employee' },
  { id: 'e6', name: 'Đỗ Thu Trang', position: 'Chuyên viên CSKH', team: 'Team Support', role: 'employee' },
  { id: 'e7', name: 'Bùi Hoàng Nam', position: 'Designer', team: 'Team Design', role: 'employee' },
  { id: 'e8', name: 'Hoàng Mai Anh', position: 'Content Writer', team: 'Team Content', role: 'employee' },
  { id: 'e9', name: 'Vũ Đức Thắng', position: 'Kế toán', team: 'Team Finance', role: 'employee' },
  { id: 'e10', name: 'Ngô Thanh Tâm', position: 'Chuyên viên pháp chế', team: 'Team Legal', role: 'employee' },
  { id: 'e11', name: 'Đặng Gia Bảo', position: 'Tester', team: 'Team QA', role: 'employee' },
  { id: 'e12', name: 'Lý Phương Thảo', position: 'Chuyên viên CSKH', team: 'Team Support', role: 'employee' },
  { id: 'e13', name: 'Phan Minh Khoa', position: 'Designer', team: 'Team Design', role: 'employee' },
  { id: 'hr1', name: 'Trần Thu Hà', position: 'Trưởng phòng', team: 'Team HR', role: 'hr' },
]

export const employeeById = (id: string) => employees.find((e) => e.id === id)
