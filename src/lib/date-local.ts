/** `YYYY-MM-DD` in local time for `<input type="date">`. */
export function localDateYYYYMMDD(d = new Date()): string {
  const z = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`
}

/** Local calendar date as `dd-mm-yyyy` (for display, exports, filenames). */
export function formatLocalDateDDMMYYYY(d: Date): string {
  const z = (n: number) => String(n).padStart(2, "0")
  return `${z(d.getDate())}-${z(d.getMonth() + 1)}-${d.getFullYear()}`
}

/** `YYYY-MM-DD` or other parseable ISO from API → `dd-mm-yyyy` for display / export. */
export function formatISODateToDDMMYYYY(iso: string | null | undefined): string {
  if (iso == null || !String(iso).trim()) return ""
  const head = String(iso).slice(0, 10)
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(head)
  if (m) return `${m[3]}-${m[2]}-${m[1]}`
  const d = new Date(iso)
  if (!Number.isNaN(d.getTime())) return formatLocalDateDDMMYYYY(d)
  return String(iso)
}

/** Datetime ISO string → `dd-mm-yyyy HH:mm` (local, 24h). */
export function formatISODateTimeDisplay(iso: string | null | undefined): string {
  if (iso == null || !String(iso).trim()) return ""
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso)
  const z = (n: number) => String(n).padStart(2, "0")
  return `${z(d.getDate())}-${z(d.getMonth() + 1)}-${d.getFullYear()} ${z(d.getHours())}:${z(d.getMinutes())}`
}
