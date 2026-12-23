import { Globe } from 'lucide-react'
import { IMAGES } from '@/config/images'

/** Logo chữ xipat (vẽ lại dạng vector). Có file logo chính thức thì thay nội dung component này. */
export default function XipatLogo({ className = '' }: { className?: string }) {
  if (IMAGES.logo) return <img src={IMAGES.logo} alt="xipat" className={`inline-block h-[1.2em] w-auto ${className}`} />
  return (
    <span className={`inline-flex items-center gap-[0.12em] font-extrabold tracking-tight text-[#0b1f4d] ${className}`} aria-label="xipat">
      xipat
      <Globe className="h-[0.8em] w-[0.8em]" strokeWidth={2.6} aria-hidden />
    </span>
  )
}
