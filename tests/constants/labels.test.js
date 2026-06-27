import { describe, it, expect } from 'vitest'
import { LABELS, labelById, allLabelIds } from '../../src/constants/labels.js'
import { DIMENSIONS, dimensionById } from '../../src/constants/dimensions.js'
import { EMOTION_TAGS } from '../../src/constants/emotionTags.js'
import { EXERCISE_TYPES, exerciseById } from '../../src/constants/exerciseTypes.js'

describe('labels constants', () => {
  it('LABELS 含 7 个标准胃刺激标签', () => {
    expect(allLabelIds()).toEqual(
      expect.arrayContaining(['spicy','oily','hot','cold','hard','raw','greasy'])
    )
    expect(allLabelIds().length).toBe(7)
  })
  it('labelById 返回中文名', () => {
    expect(labelById('spicy').cn).toBe('偏辣')
    expect(labelById('oily').cn).toBe('偏油')
  })
  it('labelById 未知 id 返回 null', () => {
    expect(labelById('nope')).toBeNull()
  })
  it('每个标签 id 唯一', () => {
    const ids = allLabelIds()
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('dimensions constants', () => {
  it('DIMENSIONS 含四个标准维度', () => {
    expect(DIMENSIONS.map((d) => d.id)).toEqual(
      expect.arrayContaining(['bloating','reflux','pain','comfort'])
    )
    expect(DIMENSIONS.length).toBe(4)
  })
  it('反酸与疼痛 desc 区分文案不同', () => {
    const reflux = dimensionById('reflux')
    const pain = dimensionById('pain')
    expect(reflux.desc).not.toBe(pain.desc)
    expect(reflux.desc).toContain('酸')
    expect(pain.desc).toContain('痛')
  })
  it('每个维度 levels 为 4 档', () => {
    DIMENSIONS.forEach((d) => {
      expect(d.levels.length).toBe(4)
    })
  })
})

describe('label-dimension 映射一致性', () => {
  it('维度 id 集合稳定且可按 id 查询', () => {
    const ids = DIMENSIONS.map((d) => d.id)
    expect(new Set(ids).size).toBe(ids.length)
    ids.forEach((id) => {
      expect(dimensionById(id)).not.toBeNull()
    })
  })
})

describe('emotionTags constants', () => {
  it('EMOTION_TAGS 非空且 id 唯一', () => {
    expect(EMOTION_TAGS.length).toBeGreaterThan(0)
    const ids = EMOTION_TAGS.map((t) => t.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('exerciseTypes constants', () => {
  it('EXERCISE_TYPES 含计划指定 7 种运动类型', () => {
    const ids = EXERCISE_TYPES.map((e) => e.id)
    expect(ids).toEqual(
      expect.arrayContaining(['walk','breath','stretch','jog','yoga','bajinduan','free'])
    )
    expect(EXERCISE_TYPES.length).toBe(7)
  })
  it('exerciseById 返回带 defaultMin 的项', () => {
    const walk = exerciseById('walk')
    expect(walk).not.toBeNull()
    expect(walk.defaultMin).toBe(15)
  })
  it('exerciseById 未知 id 返回 null', () => {
    expect(exerciseById('nope')).toBeNull()
  })
})
