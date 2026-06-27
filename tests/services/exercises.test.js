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

describe('exercises service 复用 exerciseTypes', () => {
  it('exerciseLabel 返回运动类型中文名', async () => {
    const { exerciseLabel } = await import('../../src/services/exercises.js')
    expect(exerciseLabel('walk')).toBe('散步')
    expect(exerciseLabel('bajinduan')).toBe('八段锦')
  })

  it('exerciseLabel 未知类型回退原值', async () => {
    const { exerciseLabel } = await import('../../src/services/exercises.js')
    expect(exerciseLabel('unknown')).toBe('unknown')
  })

  it('isGuided 复用 exerciseTypes guided 标记（walk 引导 / free 自由）', async () => {
    const { isGuided } = await import('../../src/services/exercises.js')
    expect(isGuided('walk')).toBe(true)
    expect(isGuided('breath')).toBe(true)
    expect(isGuided('jog')).toBe(false)
    expect(isGuided('free')).toBe(false)
  })
})

describe('exercises service CRUD', () => {
  it('createExercise 写入 type/durationMinutes/guided/recordedAt 并可 getExercise 读回', async () => {
    const { createExercise, getExercise } = await import('../../src/services/exercises.js')
    const id = await createExercise({
      openid: 'o1', type: 'walk', durationMinutes: 15
    })
    expect(typeof id).toBe('string')
    const rec = await getExercise(id)
    expect(rec.type).toBe('walk')
    expect(rec.durationMinutes).toBe(15)
    // walk 为引导型运动，guided 应自动推导为 true
    expect(rec.guided).toBe(true)
    expect(rec.recordedAt).toBeInstanceOf(Date)
    expect(rec.note).toBeNull()
  })

  it('createExercise 自由记录类型 guided 自动为 false', async () => {
    const { createExercise, listExercises } = await import('../../src/services/exercises.js')
    await createExercise({ openid: 'o1', type: 'free', durationMinutes: 10, note: '遛狗散步' })
    const list = await listExercises('o1')
    expect(list.length).toBe(1)
    expect(list[0].guided).toBe(false)
    expect(list[0].note).toBe('遛狗散步')
  })

  it('createExercise 非法 type 抛错', async () => {
    const { createExercise } = await import('../../src/services/exercises.js')
    await expect(createExercise({
      openid: 'o1', type: 'marathon', durationMinutes: 60
    })).rejects.toThrow()
  })

  it('createExercise 非正数时长抛错', async () => {
    const { createExercise } = await import('../../src/services/exercises.js')
    await expect(createExercise({
      openid: 'o1', type: 'walk', durationMinutes: 0
    })).rejects.toThrow()
    await expect(createExercise({
      openid: 'o1', type: 'walk', durationMinutes: -5
    })).rejects.toThrow()
  })

  it('createExercise 非数字时长抛错', async () => {
    const { createExercise } = await import('../../src/services/exercises.js')
    await expect(createExercise({
      openid: 'o1', type: 'walk', durationMinutes: '十五'
    })).rejects.toThrow()
  })

  it('note 可选，缺省写入 null', async () => {
    const { createExercise, listExercises } = await import('../../src/services/exercises.js')
    await createExercise({ openid: 'o1', type: 'breath', durationMinutes: 5 })
    const [rec] = await listExercises('o1')
    expect(rec.note).toBeNull()
  })

  it('listExercises 按 recordedAt 倒序（最新在前）', async () => {
    const { createExercise, listExercises } = await import('../../src/services/exercises.js')
    await createExercise({ openid: 'o1', type: 'stretch', durationMinutes: 8 })
    await createExercise({ openid: 'o1', type: 'walk', durationMinutes: 15 })
    const list = await listExercises('o1')
    expect(list.length).toBe(2)
    expect(list[0].recordedAt.getTime()).toBeGreaterThanOrEqual(list[1].recordedAt.getTime())
  })

  it('listExercises 按 openid 隔离，不返回他人记录', async () => {
    const { createExercise, listExercises } = await import('../../src/services/exercises.js')
    await createExercise({ openid: 'o1', type: 'walk', durationMinutes: 15 })
    await createExercise({ openid: 'o2', type: 'jog', durationMinutes: 20 })
    const list = await listExercises('o1')
    expect(list.length).toBe(1)
    expect(list.every((r) => r.openid === 'o1')).toBe(true)
  })

  it('listExercises 缺 openid 抛错（禁止全表查询）', async () => {
    const { listExercises } = await import('../../src/services/exercises.js')
    await expect(listExercises('')).rejects.toThrow()
    await expect(listExercises(null)).rejects.toThrow()
  })

  it('getExercise 文档不存在兜底返回 null（兜底真实云 SDK 抛错）', async () => {
    const { getExercise } = await import('../../src/services/exercises.js')
    const rec = await getExercise('not_exist_id')
    expect(rec).toBeNull()
  })

  it('totalMinutes 求和', async () => {
    const { totalMinutes } = await import('../../src/services/exercises.js')
    expect(totalMinutes([{ durationMinutes: 15 }, { durationMinutes: 5 }])).toBe(20)
  })
  it('recommendByTime 场景映射', async () => {
    const { recommendByTime } = await import('../../src/services/exercises.js')
    expect(recommendByTime('after-meal')).toBe('walk')
    expect(recommendByTime('stress')).toBe('breath')
    expect(recommendByTime('sedentary')).toBe('stretch')
    expect(recommendByTime('unknown')).toBe('walk')
  })
})