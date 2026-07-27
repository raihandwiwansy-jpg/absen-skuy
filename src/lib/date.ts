/**
 * Utility Terpusat untuk Penanganan Zona Waktu Asia/Jakarta (WIB, UTC+7)
 */

/**
 * Mengembalikan tanggal hari ini / date tertentu dalam format 'YYYY-MM-DD' di zona waktu Asia/Jakarta.
 */
export function getJakartaDateString(date: Date = new Date()): string {
  // 'en-CA' menghasilkan format YYYY-MM-DD secara konsisten
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  return formatter.format(date)
}

/**
 * Mengembalikan jam dalam format 'HH:mm:ss WIB' di zona waktu Asia/Jakarta.
 */
export function getJakartaTimeString(date: Date | string = new Date()): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const formatter = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
  return `${formatter.format(d)} WIB`
}

/**
 * Mengembalikan format tanggal Indonesia seperti '28 Juli 2026'.
 */
export function getJakartaReadableDate(date: Date | string = new Date()): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const formatter = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  return formatter.format(d)
}

/**
 * Mengonversi tanggal input/UTC lama menjadi 'YYYY-MM-DD' di zona waktu Jakarta.
 */
export function normalizeToJakartaDateString(dateInput: Date | string): string {
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    return dateInput
  }
  const d = new Date(dateInput)
  if (isNaN(d.getTime())) {
    return getJakartaDateString()
  }
  return getJakartaDateString(d)
}
