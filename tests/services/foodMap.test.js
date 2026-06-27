import { describe, it, expect } from 'vitest'
import { tagsForDish, addDishMapping } from '../../src/services/foodMap.js'

describe('foodMap', () => {
  it('tagsForDish 命中映射返回标签数组', () => {
    expect(tagsForDish('红烧肉')).toEqual(['spicy','oily'])
    expect(tagsForDish('番茄炒蛋')).toEqual([])
  })
  it('tagsForDish 未知菜名返回空数组', () => {
    expect(tagsForDish('火星菜')).toEqual([])
  })
  it('addDishMapping 运行时增补后可命中', () => {
    addDishMapping('麻婆豆腐', ['spicy','oily'])
    expect(tagsForDish('麻婆豆腐')).toEqual(['spicy','oily'])
  })
})
