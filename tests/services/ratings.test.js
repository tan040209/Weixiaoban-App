import { describe, it, expect, beforeEach } from 'vitest'

// 内存型云数据库 mock：与 db.test.js / meals.test.js 对齐 wx.cloud.database() 语义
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

describe('ratings service 纯函数', () => {
  it('averageScores 多条评分平均', async () => {
    const { averageScores } = await import('../../src/services/ratings.js')
    const list = [
      { scores: { bloating: 0, reflux: 2, pain: 0, comfort: 1 } },
      { scores: { bloating: 2, reflux: 2, pain: 0, comfort: 2 } }
    ]
    const avg = averageScores(list)
    expect(avg.bloating).toBe(1)
    expect(avg.reflux).toBe(2)
    expect(avg.comfort).toBe(1.5)
  })

  it('averageScores 空列表返回全 0', async () => {
    const { averageScores } = await import('../../src/services/ratings.js')
    const avg = averageScores([])
    expect(avg).toEqual({ bloating: 0, reflux: 0, pain: 0, comfort: 0 })
  })

  it('isSevere 任一维度≥2 视为较重', async () => {
    const { isSevere } = await import('../../src/services/ratings.js')
    expect(isSevere({ bloating: 0, reflux: 2, pain: 0, comfort: 0 })).toBe(true)
    expect(isSevere({ bloating: 1, reflux: 1, pain: 1, comfort: 1 })).toBe(false)
    expect(isSevere({ bloating: 3, reflux: 0, pain: 0, comfort: 0 })).toBe(true)
  })
})

describe('ratings service CRUD + mealId 关联', () => {
  it('saveRating 写入四档评分并按 mealId 读回（一餐一条）', async () => {
    const { saveRating, getRatingForMeal } = await import('../../src/services/ratings.js')
    await saveRating({
      openid: 'o1',
      mealId: 'm1',
      scores: { bloating: 0, reflux: 2, pain: 0, comfort: 1 },
      hungerBeforeNext: 'justRight'
    })
    const got = await getRatingForMeal('m1')
    expect(got).not.toBeNull()
    expect(got.mealId).toBe('m1')
    expect(got.scores).toEqual({ bloating: 0, reflux: 2, pain: 0, comfort: 1 })
    expect(got.hungerBeforeNext).toBe('justRight')
    expect(got.ratedAt).toBeInstanceOf(Date)
  })

  it('getRatingForMeal 仅按 mealId 关联，不串其它餐', async () => {
    const { saveRating, getRatingForMeal } = await import('../../src/services/ratings.js')
    await saveRating({
      openid: 'o1', mealId: 'm1',
      scores: { bloating: 1, reflux: 1, pain: 1, comfort: 1 }
    })
    await saveRating({
      openid: 'o1', mealId: 'm2',
      scores: { bloating: 0, reflux: 0, pain: 0, comfort: 0 }
    })
    const got = await getRatingForMeal('m1')
    expect(got.scores.reflux).toBe(1)
    expect(got.mealId).toBe('m1')
  })

  it('getRatingForMeal 该餐无评分时返回 null（兜底异常路径）', async () => {
    const { getRatingForMeal } = await import('../../src/services/ratings.js')
    const got = await getRatingForMeal('no-such-meal')
    expect(got).toBeNull()
  })

  it('saveRating 四档评分越界抛错（4 不在 0-3）', async () => {
    const { saveRating } = await import('../../src/services/ratings.js')
    await expect(saveRating({
      openid: 'o1', mealId: 'm1',
      scores: { bloating: 4, reflux: 0, pain: 0, comfort: 0 }
    })).rejects.toThrow()
  })

  it('saveRating 非整数评分抛错', async () => {
    const { saveRating } = await import('../../src/services/ratings.js')
    await expect(saveRating({
      openid: 'o1', mealId: 'm1',
      scores: { bloating: 1.5, reflux: 0, pain: 0, comfort: 0 }
    })).rejects.toThrow()
  })

  it('saveRating hungerBeforeNext 可选，缺省为 null', async () => {
    const { saveRating, getRatingForMeal } = await import('../../src/services/ratings.js')
    await saveRating({
      openid: 'o1', mealId: 'm1',
      scores: { bloating: 0, reflux: 0, pain: 0, comfort: 0 }
    })
    const got = await getRatingForMeal('m1')
    expect(got.hungerBeforeNext).toBeNull()
  })
})
