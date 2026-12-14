import { useSyncExternalStore } from 'react'

// Store tối giản dùng chung giữa các trang (giả lập state phía server khi chưa có backend)
export function createStore<T>(initial: T) {
  let state = initial
  const listeners = new Set<() => void>()
  const subscribe = (l: () => void) => {
    listeners.add(l)
    return () => {
      listeners.delete(l)
    }
  }
  const getState = () => state

  return {
    getState,
    setState(next: T | ((s: T) => T)) {
      state = typeof next === 'function' ? (next as (s: T) => T)(state) : next
      listeners.forEach((l) => l())
    },
    useState: () => useSyncExternalStore(subscribe, getState),
  }
}
