import { Outlet } from 'react-router-dom'
import { Bot, Sparkles } from 'lucide-react'
import Sidebar from './Sidebar'
import Header from './Header'

export default function AppLayout() {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="flex-1 px-6 pb-10 pt-2.5">
          <Outlet />
        </main>
      </div>

      {/* Nút AI bám cạnh phải */}
      <button
        type="button"
        className="fixed right-0 top-[450px] grid h-10 w-[42px] place-items-center rounded-l-full border border-r-0 border-gray-200 bg-white shadow"
        aria-label="AI"
      >
        <Sparkles className="h-5 w-5 text-blue-600" />
      </button>

      {/* Chatbot */}
      <button
        type="button"
        className="fixed bottom-[18px] right-7 grid h-14 w-14 place-items-center rounded-full bg-brand shadow-lg shadow-brand/30"
        aria-label="Trợ lí Xipat"
      >
        <Bot className="h-6 w-6 text-white" />
        <span className="absolute -right-0.5 -top-1 h-3 w-3 rounded-full border-2 border-white bg-green-500" />
      </button>
    </div>
  )
}
