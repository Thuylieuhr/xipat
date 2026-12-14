import { useLocation } from 'react-router-dom'

export default function Placeholder() {
  const { pathname } = useLocation()
  return (
    <div>
      <h1 className="mb-6 mt-1.5 text-xl font-bold">Đang phát triển</h1>
      <p className="text-gray-500">Trang <code>{pathname}</code> chưa được dựng.</p>
    </div>
  )
}
