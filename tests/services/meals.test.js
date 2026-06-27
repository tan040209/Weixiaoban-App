import { describe, it, expect, beforeEach } from 'vitest'

// 内存型云数据库 mock：与 db.test.js 对齐 wx.cloud.database() 语义
beforeEach(() => {
  const mem = {}
  global.wx = {
    cloud: {
      database: () => ({
        collection: (name) => ({
          add: async ({ data }) => {
            const id = 'id_' + Object.keys(mem).length
            mem[id] = { _id: id, ...data }
            return { _id: id }
          },
          doc: (id) => ({
            // 真实云 SDK：doc(id).get() 不存在时抛错，mock 对齐异常路径
            get: async () => {
              const doc = mem[id]
              if (!doc) throw new Error('document with "' + id + '" does not exist')
              return { data: [doc] }
            },
            update: async ({ data }) => {
              mem[id] = { ...mem[id], ...data }
              return { stats: { updated: 1 } }
            },
            remove: async () => { delete mem[id]; return { stats: { removed: 1 } } }
          }),
          where: (cond) => {
            const filtered = () => Object.values(mem).filter((r) =>
              Object.keys(cond).every((k) => r[k] === cond[k])
            )
            return {
              get: async () => ({ data: filtered() }),
              orderBy: (field, dir) => {
                const sorted = [...filtered()].sort((a, b) => {
                  const av = a[field]; const bv = b[field]
                  if (av === bv) return 0
                  const cmp = av > bv ? 1 : -1
                  return dir === 'desc' ? -cmp : cmp
                })
                return { get: async () => ({ data: sorted }) }
              }
            }
          }
        })
      })
    }
  }
})

describe('meals service 纯函数', () => {
  it('predictFullHours 按标签估算（辣+油→较长）', async () => {
    const { predictFullHours } = await import('../../src/services/meals.js')
    expect(predictFullHours(['spicy', 'oily'])).toBeGreaterThan(3.5)
    expect(predictFullHours([])).toBeLessThan(3.5)
  })

  it('actualFullHours = (下一顿开始 - 上一顿开始) 小时', async () => {
    const { actualFullHours } = await import('../../src/services/meals.js')
    const prev = new Date('2026-06-27T12:00:00+08:00')
    const next = new Date('2026-06-27T15:30:00+08:00')
    expect(actualFullHours(prev, next)).toBeCloseTo(3.5, 1)
  })

  it('mealTypeLabel 中文', async () => {
    const { mealTypeLabel } = await import('../../src/services/meals.js')
    expect(mealTypeLabel('lunch')).toBe('午餐')
    expect(mealTypeLabel('snack')).toBe('加餐')
  })

  it('actualFullHours 跨天连餐仍为客观事件差', async () => {
    const { actualFullHours } = await import('../../src/services/meals.js')
    const dinner = new Date('2026-06-27T19:00:00+08:00')
    const breakfast = new Date('2026-06-28T07:00:00+08:00')
    expect(actualFullHours(dinner, breakfast)).toBeCloseTo(12, 1)
  })
})

describe('meals service CRUD + 管饱时长', () => {
  it('createMeal 写入 predictedFullHours 并可 listMeals 读回（按 startedAt 倒序）', async () => {
    const { createMeal, listMeals } = await import('../../src/services/meals.js')
    await createMeal({
      openid: 'o1', mealType: 'lunch',
      startedAt: new Date('2026-06-27T12:00:00+08:00'),
      dishes: [{ name: '麻辣香锅', tags: ['spicy', 'oily'] }]
    })
    await createMeal({
      openid: 'o1', mealType: 'dinner',
      startedAt: new Date('2026-06-27T18:00:00+08:00'),
      dishes: [{ name: '白粥', tags: [] }]
    })
    const list = await listMeals('o1')
    expect(list.length).toBe(2)
    // 倒序：dinner 在前
    expect(list[0].mealType).toBe('dinner')
    // 辣+油预测 > 3.5，清淡 < 3.5
    expect(list[1].predictedFullHours).toBeGreaterThan(3.5)
    expect(list[0].predictedFullHours).toBeLessThan(3.5)
  })

  it('listMeals 仅返回本人 openid 隔离', async () => {
    const { createMeal, listMeals } = await import('../../src/services/meals.js')
    await createMeal({ openid: 'o1', mealType: 'lunch', startedAt: new Date('2026-06-27T12:00:00+08:00'), dishes: [] })
    await createMeal({ openid: 'o2', mealType: 'lunch', startedAt: new Date('2026-06-27T12:00:00+08:00'), dishes: [] })
    const list = await listMeals('o1')
    expect(list.length).toBe(1)
    expect(list[0].openid).toBe('o1')
  })

  it('实际管饱时长 = 下一顿开始 - 上一顿开始（串联两餐）', async () => {
    const { createMeal, listMeals, actualFullHours } = await import('../../src/services/meals.js')
    await createMeal({ openid: 'o1', mealType: 'lunch', startedAt: new Date('2026-06-27T12:00:00+08:00'), dishes: [] })
    await createMeal({ openid: 'o1', mealType: 'dinner', startedAt: new Date('2026-06-27T15:30:00+08:00'), dishes: [] })
    const [dinner, lunch] = await listMeals('o1')
    const actual = actualFullHours(new Date(lunch.startedAt), new Date(dinner.startedAt))
    expect(actual).toBeCloseTo(3.5, 1)
  })

  it('主观饥饿标注可选，不阻碍 createMeal 流程', async () => {
    const { createMeal, listMeals } = await import('../../src/services/meals.js')
    await createMeal({
      openid: 'o1', mealType: 'lunch',
      startedAt: new Date('2026-06-27T12:00:00+08:00'),
      dishes: [{ name: '米饭', tags: [] }],
      hungerBeforeNext: 'justRight'
    })
    const [meal] = await listMeals('o1')
    expect(meal.hungerBeforeNext).toBe('justRight')
  })

  it('listMeals 缺 openid 抛错（禁止全表查询）', async () => {
    const { listMeals } = await import('../../src/services/meals.js')
    await expect(listMeals('')).rejects.toThrow()
  })
})
