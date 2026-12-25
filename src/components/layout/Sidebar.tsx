import { Fragment, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  ChevronRight, KeyRound, LogOut, ClipboardCheck, type LucideIcon,
} from 'lucide-react'
import { useCurrentUser } from '@/store/session'
import { useReports } from '@/store/fiveS'
import { ROLE_LABEL, type Role } from '@/data/mockEmployees'

type MenuChild = { label: string; to: string; roles?: Role[] } // roles: bỏ trống = mọi vai trò

type MenuItem = {
  key: string
  label: string
  icon: LucideIcon
  to?: string
  children?: MenuChild[]
}

// Cấu hình menu — thêm mục cho tính năng mới ở đây
export const MENU: MenuItem[] = [
  {
    key: '5s', label: '5S', icon: ClipboardCheck,
    children: [
      { label: 'Tổng quan', to: '/5s/overview' },
      { label: 'Báo lỗi', to: '/5s/report' },
      { label: 'Lỗi của tôi', to: '/5s/my-violations' },
      { label: 'Thể lệ 5S Champion', to: '/5s/rules' },
      // Hạng của team không có trên menu: xem ở Tổng quan, bấm khối "Hạng của team" để mở trang chi tiết (xem các quý trước)
      // Màn của HR để dưới cùng
      { label: 'Duyệt báo lỗi', to: '/5s/review', roles: ['hr'] },
      { label: 'Báo cáo thống kê', to: '/5s/stats', roles: ['hr'] },
    ],
  },
]

/** mobileOpen: trên điện thoại menu là ngăn kéo, mở bằng nút ở Header */
export default function Sidebar({ mobileOpen }: { mobileOpen: boolean }) {
  const { pathname } = useLocation()
  const user = useCurrentUser()
  const reports = useReports()
  const [open, setOpen] = useState<string | null>(
    () => MENU.find((m) => m.children?.some((c) => pathname.startsWith(c.to)))?.key ?? MENU[0].key,
  )

  const menu = MENU.map((m) => ({
    ...m,
    children: m.children?.filter((c) => !c.roles || c.roles.includes(user.role)),
  }))
  const badges: Record<string, number> = {
    '/5s/review': reports.filter((r) => r.status === 'pending' || r.appeal?.status === 'pending').length,
  }

  return (
    <aside className={`fixed inset-y-0 left-0 z-40 flex h-dvh w-[260px] flex-none flex-col border-r border-gray-200 bg-white transition-transform md:visible md:sticky md:top-0 md:z-auto md:h-screen md:w-[219px] md:translate-x-0 ${
        mobileOpen ? '' : 'invisible -translate-x-full'
      }`}>
      <nav className="flex flex-col gap-1 overflow-y-auto px-2.5 py-4">
        {menu.map((item) => {
          const Icon = item.icon
          const active = item.children?.some((c) => pathname.startsWith(c.to)) ?? pathname === item.to
          const base = `flex h-10 w-full items-center gap-3 rounded-md px-2.5 text-left text-sm hover:bg-gray-100 ${
            active ? 'font-semibold text-gray-900' : 'font-medium text-gray-800'
          }`

          if (!item.children) {
            return (
              <NavLink key={item.key} to={item.to!} className={base}>
                <Icon className="h-[19px] w-[19px] flex-none" strokeWidth={2} />
                {item.label}
              </NavLink>
            )
          }

          const isOpen = open === item.key
          return (
            <div key={item.key}>
              <button className={base} onClick={() => setOpen(isOpen ? null : item.key)}>
                <Icon className="h-[19px] w-[19px] flex-none" strokeWidth={2} />
                {item.label}
                <ChevronRight
                  className={`ml-auto h-4 w-4 text-gray-700 transition-transform ${isOpen ? 'rotate-90' : ''}`}
                />
              </button>
              {isOpen && (
                <div className="ml-[31px] mt-1 flex flex-col gap-0.5 border-l border-gray-200 pl-2">
                  {item.children.map((c, i, all) => (
                    <Fragment key={c.to}>
                    {c.roles && !all[i - 1]?.roles && (
                      <div className="mt-2 border-t border-gray-200 px-2.5 pb-1 pt-3 text-[11px] font-semibold uppercase text-gray-400">
                        Dành cho HR
                      </div>
                    )}
                    <NavLink
                      to={c.to}
                      className={({ isActive }) =>
                        `rounded-md px-2.5 py-3 text-[15px] md:py-2 md:text-[13px] hover:bg-gray-100 ${
                          isActive ? 'bg-gray-100 font-semibold text-gray-900' : 'text-gray-600'
                        }`
                      }
                    >
                      <span className="flex items-center">
                        {c.label}
                        {!!badges[c.to] && (
                          <span className="ml-auto rounded-full bg-red-500 px-1.5 text-[11px] font-semibold leading-[18px] text-white">
                            {badges[c.to]}
                          </span>
                        )}
                      </span>
                    </NavLink>
                    </Fragment>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </nav>

      <div className="mt-auto flex items-center gap-2 border-t border-gray-200 px-[18px] py-5">
        <div className="min-w-0 flex-1">
          <div className="truncate text-[12.5px] text-gray-900">{user.name}</div>
          <div className="mt-0.5 text-xs text-gray-500">{user.position} · {ROLE_LABEL[user.role]}</div>
        </div>
        <button className="p-1 text-gray-500 hover:text-gray-800" title="Đổi mật khẩu">
          <KeyRound className="h-[17px] w-[17px]" />
        </button>
        <button className="p-1 text-gray-500 hover:text-gray-800" title="Đăng xuất">
          <LogOut className="h-[17px] w-[17px]" />
        </button>
      </div>
    </aside>
  )
}
