import { describe, it, expect } from 'vitest'
import { formatHM, addMinutes, startOfWeek, toDateKey } from '../../src/utils/time.js'

describe('time utils', () => {
  it('formatHM 把 08:30 字符串格式化', () => {
    expect(formatHM('08:30')).toBe('08:30')
  })
  it('addMinutes 给定 Date 加分钟返回新 Date', () => {
    const base = new Date('2026-06-27T12:00:00+08:00')
    const next = addMinutes(base, 90)
    expect(next.getHours()).toBe(13)
    expect(next.getMinutes()).toBe(30)
  })
  it('startOfWeek 返回本周一 00:00（周日算本周末）', () => {
    const sun = new Date('2026-06-28T10:00:00+08:00') // 周日
    const mon = startOfWeek(sun)
    expect(mon.getDay()).toBe(1)
    expect(mon.getHours()).toBe(0)
  })
  it('toDateKey 返回 YYYY-MM-DD', () => {
    const d = new Date('2026-06-27T15:30:00+08:00')
    expect(toDateKey(d)).toBe('2026-06-27')
  })
})
