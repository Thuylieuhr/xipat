import { createStore } from './createStore'
import { employeeById, type Employee } from '@/data/mockEmployees'

// Người dùng đang đăng nhập (giả lập) — đổi qua bộ chọn "Demo" ở Header
const sessionStore = createStore({ currentUserId: 'e1' })

export function useCurrentUser(): Employee {
  const { currentUserId } = sessionStore.useState()
  return employeeById(currentUserId)!
}

export const setCurrentUser = (id: string) => sessionStore.setState({ currentUserId: id })
