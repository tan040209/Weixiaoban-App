import { describe, it, expect } from 'vitest'
import { isValidScoreLevel, isValidDuration } from '../../src/utils/validators.js'

describe('validators', () => {
  it('isValidScoreLevel 0-3 合法', () => {
    expect(isValidScoreLevel(0)).toBe(true)
    expect(isValidScoreLevel(3)).toBe(true)
    expect(isValidScoreLevel(4)).toBe(false)
    expect(isValidScoreLevel(-1)).toBe(false)
  })
  it('isValidDuration 1-300 分钟合法', () => {
    expect(isValidDuration(1)).toBe(true)
    expect(isValidDuration(300)).toBe(true)
    expect(isValidDuration(0)).toBe(false)
    expect(isValidDuration(301)).toBe(false)
  })
})
