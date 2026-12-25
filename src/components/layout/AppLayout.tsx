import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Bot, Sparkles } from 'lucide-react'
import Sidebar from './Sidebar'
import Header from './Header'

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false) // chỉ dùng trên điện thoại
  const { pathname } = useLocation()
  useEffect(() => {
    setMenuOpen(false)
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="flex min-h-screen">
      {menuOpen && <div className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={() => setMenuOpen(false)} />}
      <Sidebar mobileOpen={menuOpen} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header onMenu={() => setMenuOpen(true)} />
        <main className="flex-1 px-3 pb-10 pt-2.5 md:px-6">
          <Outlet />
        </main>
      </div>

      {/* Hai nút nổi ẩn trên điện thoại vì đè lên nút Gửi HR */}
      {/* Nút AI bám cạnh phải */}
      <button
        type="button"
        className="fixed right-0 top-[450px] hidden h-10 w-[42px] place-items-center rounded-l-full border border-r-0 border-gray-200 bg-white shadow md:grid"
        aria-label="AI"
      >
        <Sparkles className="h-5 w-5 text-blue-600" />
      </button>

      {/* Chatbot */}
      <button
        type="button"
        className="fixed bottom-[18px] right-7 hidden h-14 w-14 place-items-center rounded-full bg-brand shadow-lg shadow-brand/30 md:grid"
        aria-label="Trợ lí Xipat"
      >
        <Bot className="h-6 w-6 text-white" />
        <span className="absolute -right-0.5 -top-1 h-3 w-3 rounded-full border-2 border-white bg-green-500" />
      </button>
    </div>
  )
}
