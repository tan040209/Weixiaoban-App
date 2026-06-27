import { describe, it, expect } from 'vitest'
import { instantAdvice } from '../../src/services/insights.js'

describe('instantAdvice', () => {
  it('辣+紧张 → 散步建议', () => {
    const s = instantAdvice({
      context: 'meal',
      dishTags: ['spicy','oily'],
      mood: 30
    })
    expect(s).toMatch(/散步/)
    expect(s).toMatch(/辣/)
  })
  it('情绪通道低落 → 腹式呼吸建议', () => {
    const s = instantAdvice({ context: 'emotion', mood: 20 })
    expect(s).toMatch(/腹式呼吸/)
  })
  it('评分反酸重 → 避免躺下', () => {
    const s = instantAdvice({
      context: 'rating',
      scores: { bloating: 0, reflux: 3, pain: 0, comfort: 0 }
    })
    expect(s).toMatch(/避免.*躺下|不要躺/)
  })
  it('无特殊输入 → 默认温暖提示', () => {
    const s = instantAdvice({ context: 'meal', dishTags: [], mood: 60 })
    expect(s.length).toBeGreaterThan(0)
  })
})
