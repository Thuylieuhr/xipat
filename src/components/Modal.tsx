import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

type Props = {
  open: boolean
  onClose: () => void
  title: React.ReactNode
  children: React.ReactNode
  footer?: React.ReactNode
  width?: number
}

// Các modal đang mở, modal mở sau nằm trên cùng — Esc chỉ đóng modal trên cùng
const stack: symbol[] = []

export default function Modal({ open, onClose, title, children, footer, width = 720 }: Props) {
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    if (!open) return
    const id = Symbol()
    stack.push(id)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && stack.at(-1) === id && closeRef.current()
    window.addEventListener('keydown', onKey)
    return () => {
      stack.splice(stack.indexOf(id), 1)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-2 md:p-4" onMouseDown={onClose}>
      <div
        className="flex max-h-[90vh] w-full flex-col rounded-lg bg-white shadow-xl"
        style={{ maxWidth: width }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center border-b border-gray-100 px-4 py-3 md:px-6 md:py-4">
          <h3 className="text-base font-semibold">{title}</h3>
          <button className="ml-auto rounded p-1 text-gray-500 hover:bg-gray-100" onClick={onClose} aria-label="Đóng">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-auto px-4 py-4 md:px-6 md:py-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-gray-100 px-4 py-3 md:px-6 md:py-4">{footer}</div>}
      </div>
    </div>
  )
}
