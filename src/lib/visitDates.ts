// A trip in India keeps the same calendar date even after the traveller returns home.
const timeZone = 'Asia/Kolkata'
const year = new Intl.DateTimeFormat('en-IN', { timeZone, year: 'numeric' })
const month = new Intl.DateTimeFormat('en-US', { timeZone, month: 'short', year: 'numeric' })
const day = new Intl.DateTimeFormat('en-IN', { timeZone, day: 'numeric', month: 'short', year: 'numeric' })
const short = new Intl.DateTimeFormat('en-IN', { timeZone, day: 'numeric', month: 'short' })
const postmark = new Intl.DateTimeFormat('en-GB', { timeZone, day: '2-digit', month: 'short', year: 'numeric' })

function format(date: string | Date, formatter: Intl.DateTimeFormat, fallback = '') {
  const d = new Date(date)
  return Number.isNaN(d.getTime()) ? fallback : formatter.format(d)
}

export const indiaYear = (date: string | Date) => format(date, year)
export const formatStampMonth = (iso: string) => format(iso, month).toUpperCase()
export const formatFullDate = (iso: string) => format(iso, day, iso)
export const formatShortDate = (iso: string) => format(iso, short)
export const stampDate = (iso: string) => format(iso, postmark).toUpperCase()
