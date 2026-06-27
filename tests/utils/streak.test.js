import { describe, it, expect } from 'vitest'
import { computeStreak } from '../../src/utils/streak.js'

describe('computeStreak', () => {
  it('连续日期返回 streak', () => {
    const today = new Date('2026-06-27T10:00:00+08:00')
    const dates = ['2026-06-25','2026-06-26','2026-06-27'].map((d) => new Date(d))
    expect(computeStreak(dates, today)).toBe(3)
  })
  it('中断后只算最近连续段', () => {
    const today = new Date('2026-06-27T10:00:00+08:00')
    const dates = ['2026-06-22','2026-06-26','2026-06-27'].map((d) => new Date(d))
    expect(computeStreak(dates, today)).toBe(2)
  })
  it('空列表返回 0', () => {
    expect(computeStreak([], new Date())).toBe(0)
  })
})
