import { toDateKey } from './time.js'

export function computeStreak(recordDates, today) {
  if (recordDates.length === 0) return 0
  const keys = new Set(recordDates.map((d) => toDateKey(new Date(d))))
  let streak = 0
  const cursor = new Date(today)
  for (;;) {
    const key = toDateKey(cursor)
    if (keys.has(key)) {
      streak++
      cursor.setDate(cursor.getDate() - 1)
    } else {
      break
    }
  }
  return streak
}
