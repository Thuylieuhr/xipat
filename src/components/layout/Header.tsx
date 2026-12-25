import { useState } from 'react'
import { Globe, Menu, Moon } from 'lucide-react'
import NotificationBell from './NotificationBell'
import { employees, ROLE_LABEL } from '@/data/mockEmployees'
import { setCurrentUser, useCurrentUser } from '@/store/session'

export default function Header({ onMenu }: { onMenu: () => void }) {
  const [lang, setLang] = useState<'VI' | 'EN'>('VI')
  const user = useCurrentUser()

  return (
    <header className="sticky top-0 z-10 flex h-[57px] items-center justify-end gap-0.5 border-b border-gray-200 bg-white pl-1.5 pr-4 md:pl-6 md:pr-[34px]">
      <button className="mr-1 grid h-11 w-11 flex-none place-items-center text-gray-700 md:hidden" onClick={onMenu} aria-label="Mở menu">
        <Menu className="h-5 w-5" />
      </button>
      {/* Chỉ để demo phân quyền khi chưa có đăng nhập thật */}
      <label className="mr-auto flex min-w-0 items-center gap-2 rounded-md border border-dashed border-amber-300 bg-amber-50 px-2 py-1 text-xs text-amber-800">
        <span className="whitespace-nowrap">Demo<span className="hidden md:inline"> đăng nhập</span>:</span>
        <select
          value={user.id}
          onChange={(e) => setCurrentUser(e.target.value)}
          className="min-w-0 bg-transparent font-medium outline-none"
        >
          {employees.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name} ({ROLE_LABEL[e.role]})
            </option>
          ))}
        </select>
      </label>
      <NotificationBell key={user.id} />
      <div className="hidden items-center gap-0.5 md:flex">
      <IconBtn><Globe className="h-4 w-4" /></IconBtn>
      {(['VI', 'EN'] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          className={`rounded-[5px] px-[7px] py-1 text-xs font-semibold ${
            lang === l ? 'bg-indigo-100 text-blue-900' : 'text-gray-700'
          }`}
        >
          {l}
        </button>
      ))}
      <span className="mx-2.5 h-[22px] w-px bg-gray-200" />
      <IconBtn><Moon className="h-4 w-4" /></IconBtn>
      </div>
    </header>
  )
}

function IconBtn({ children }: { children: React.ReactNode }) {
  return (
    <button className="grid h-7 w-7 place-items-center rounded-md text-gray-600 hover:bg-gray-100">
      {children}
    </button>
  )
}
