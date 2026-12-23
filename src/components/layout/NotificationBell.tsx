import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { useCurrentUser } from '@/store/session'
import { markAllRead, markRead, useNotifications } from '@/store/notifications'
import { fmtDateTime } from '@/lib/date'

export default function NotificationBell() {
  const me = useCurrentUser()
  const list = useNotifications(me.id)
  const unread = list.filter((n) => !n.read).length
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        className="relative grid h-7 w-7 place-items-center rounded-md text-gray-600 hover:bg-gray-100"
        onClick={() => setOpen(!open)}
        aria-label={`Thông báo${unread ? `, ${unread} chưa đọc` : ''}`}
        aria-expanded={open}
      >
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-red-500 px-1 text-center text-[10px] font-semibold leading-4 text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-9 z-20 w-[380px] rounded-lg border border-gray-200 bg-white shadow-lg">
          <div className="flex items-center border-b border-gray-100 px-4 py-3">
            <span className="text-sm font-semibold">Thông báo</span>
            {unread > 0 && (
              <button className="ml-auto text-xs font-medium text-brand hover:underline" onClick={() => markAllRead(me.id)}>
                Đánh dấu đã đọc tất cả
              </button>
            )}
          </div>
          {list.length === 0 ? (
            <p className="px-4 py-8 text-center text-gray-500">Chưa có thông báo nào.</p>
          ) : (
            <ul className="max-h-[420px] divide-y divide-gray-100 overflow-y-auto">
              {list.map((n) => (
                <li key={n.id}>
                  <button
                    className={`flex w-full gap-3 px-4 py-3 text-left hover:bg-gray-50 ${n.read ? '' : 'bg-blue-50/50'}`}
                    onClick={() => {
                      markRead(n.id)
                      setOpen(false)
                      navigate(`/5s/my-violations?report=${n.reportId}`)
                    }}
                  >
                    <span className={`mt-1.5 h-2 w-2 flex-none rounded-full ${n.read ? 'bg-transparent' : 'bg-red-500'}`} />
                    <span className="min-w-0 flex-1">
                      <span className={`block text-[13px] ${n.read ? 'font-medium' : 'font-semibold'}`}>{n.title}</span>
                      <span className="mt-0.5 block text-[13px] text-gray-600">{n.body}</span>
                      <span className="mt-1 block text-xs text-gray-400">{fmtDateTime(n.createdAt)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
