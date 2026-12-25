const pad = (n: number) => String(n).padStart(2, '0')

export const fmtDate = (d: Date | string) => {
  const x = new Date(d)
  return `${pad(x.getDate())}/${pad(x.getMonth() + 1)}/${x.getFullYear()}`
}

export const fmtDateTime = (d: Date | string) => {
  const x = new Date(d)
  return `${pad(x.getHours())}:${pad(x.getMinutes())} ${fmtDate(x)}`
}

/** Ngày theo giờ địa phương, dạng YYYY-MM-DD (so sánh chuỗi được) */
export const dayKey = (d: Date | string) => {
  const x = new Date(d)
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`
}

/** Giá trị cho <input type="datetime-local"> */
export const toInputDateTime = (d: Date) => `${dayKey(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`

export type PeriodType = 'week' | 'month' | 'quarter' | 'year'
export type Period = { start: Date; end: Date; label: string } // end: không bao gồm

/** Kỳ thứ `offset` tính từ kỳ hiện tại (0 = kỳ này, -1 = kỳ trước…). Tuần bắt đầu từ thứ Hai. */
export function getPeriod(type: PeriodType, offset: number, now = new Date()): Period {
  const y = now.getFullYear()
  const m = now.getMonth()

  if (type === 'week') {
    const start = new Date(y, m, now.getDate() - ((now.getDay() + 6) % 7) + offset * 7)
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7)
    const last = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 1)
    return { start, end, label: `${fmtDate(start)} – ${fmtDate(last)}` }
  }
  if (type === 'month') {
    const start = new Date(y, m + offset, 1)
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 1)
    return { start, end, label: `Tháng ${start.getMonth() + 1}/${start.getFullYear()}` }
  }
  if (type === 'quarter') {
    const start = new Date(y, Math.floor(m / 3) * 3 + offset * 3, 1)
    const end = new Date(start.getFullYear(), start.getMonth() + 3, 1)
    return { start, end, label: `Quý ${start.getMonth() / 3 + 1}/${start.getFullYear()}` }
  }
  const start = new Date(y + offset, 0, 1)
  return { start, end: new Date(y + offset + 1, 0, 1), label: `Năm ${y + offset}` }
}

export const inPeriod = (iso: string, p: Period) => {
  const t = new Date(iso).getTime()
  return t >= p.start.getTime() && t < p.end.getTime()
}
