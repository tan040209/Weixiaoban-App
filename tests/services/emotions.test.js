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

describe('emotions service 纯函数', () => {
  it('extractKeywords 从文本提取情境标签候选词', async () => {
    const { extractKeywords } = await import('../../src/services/emotions.js')
    expect(extractKeywords('加班到很晚，好累')).toEqual(
      expect.arrayContaining(['work', 'tired'])
    )
    expect(extractKeywords('和朋友吵架了')).toEqual(
      expect.arrayContaining(['people'])
    )
    expect(extractKeywords('吃什么都没事')).toEqual([])
  })

  it('extractKeywords 空/无文本返回空数组', async () => {
    const { extractKeywords } = await import('../../src/services/emotions.js')
    expect(extractKeywords('')).toEqual([])
    expect(extractKeywords(null)).toEqual([])
    expect(extractKeywords(undefined)).toEqual([])
  })

  it('avgMood 多条 mood 平均', async () => {
    const { avgMood } = await import('../../src/services/emotions.js')
    expect(avgMood([{ mood: 20 }, { mood: 60 }])).toBe(40)
    expect(avgMood([])).toBe(50) // 空集返回中性 50
  })

  it('avgMood 平均取整（四舍五入）', async () => {
    const { avgMood } = await import('../../src/services/emotions.js')
    // (10+20+24)/3 = 18
    expect(avgMood([{ mood: 10 }, { mood: 20 }, { mood: 24 }])).toBe(18)
  })
})

describe('emotions service 两通道 CRUD', () => {
  it('通道一·scheduled：定时打卡写入 channel/mood/tags 且按 openid 读回', async () => {
    const { createEmotion, listEmotions } = await import('../../src/services/emotions.js')
    const id = await createEmotion({
      openid: 'o1', channel: 'scheduled', mood: 72, tags: ['work']
    })
    expect(typeof id).toBe('string')
    const list = await listEmotions('o1')
    expect(list.length).toBe(1)
    const rec = list[0]
    expect(rec.channel).toBe('scheduled')
    expect(rec.mood).toBe(72)
    expect(rec.tags).toEqual(['work'])
    expect(rec.text).toBeNull()
    expect(rec.recordedAt).toBeInstanceOf(Date)
  })

  it('通道二·freeNote：随心记文字自动提取标签（tags 缺省走 extractKeywords）', async () => {
    const { createEmotion, listEmotions } = await import('../../src/services/emotions.js')
    await createEmotion({
      openid: 'o1', channel: 'freeNote', mood: 30, text: '加班到很晚，好累'
    })
    const list = await listEmotions('o1')
    expect(list.length).toBe(1)
    const rec = list[0]
    expect(rec.channel).toBe('freeNote')
    expect(rec.text).toBe('加班到很晚，好累')
    expect(rec.tags).toEqual(expect.arrayContaining(['work', 'tired']))
  })

  it('两通道区分：scheduled 与 freeNote 各自独立写入选 channel 不串', async () => {
    const { createEmotion, listEmotions } = await import('../../src/services/emotions.js')
    await createEmotion({ openid: 'o1', channel: 'scheduled', mood: 80, tags: ['sleep'] })
    await createEmotion({ openid: 'o1', channel: 'freeNote', mood: 25, text: '和朋友吵架了' })
    const list = await listEmotions('o1')
    expect(list.length).toBe(2)
    const channels = list.map((r) => r.channel).sort()
    expect(channels).toEqual(['freeNote', 'scheduled'])
  })

  it('createEmotion mood 钳制到 0-100', async () => {
    const { createEmotion, listEmotions } = await import('../../src/services/emotions.js')
    await createEmotion({ openid: 'o1', channel: 'scheduled', mood: 150, tags: [] })
    await createEmotion({ openid: 'o1', channel: 'scheduled', mood: -30, tags: [] })
    const list = await listEmotions('o1')
    expect(list.map((r) => r.mood).sort((a, b) => a - b)).toEqual([0, 100])
  })

  it('listEmotions 按 recordedAt 倒序（最新在前）', async () => {
    const { createEmotion, listEmotions } = await import('../../src/services/emotions.js')
    await createEmotion({ openid: 'o1', channel: 'scheduled', mood: 60, tags: [] })
    await createEmotion({ openid: 'o1', channel: 'scheduled', mood: 40, tags: [] })
    const list = await listEmotions('o1')
    expect(list[0].recordedAt.getTime()).toBeGreaterThanOrEqual(list[1].recordedAt.getTime())
  })

  it('listEmotions 按 openid 隔离，不返回他人记录', async () => {
    const { createEmotion, listEmotions } = await import('../../src/services/emotions.js')
    await createEmotion({ openid: 'o1', channel: 'scheduled', mood: 60, tags: [] })
    await createEmotion({ openid: 'o2', channel: 'freeNote', mood: 30, text: '加班' })
    const list = await listEmotions('o1')
    expect(list.length).toBe(1)
    expect(list.every((r) => r.openid === 'o1')).toBe(true)
  })

  it('listEmotions 缺 openid 抛错（禁止无 openid 全表查询）', async () => {
    const { listEmotions } = await import('../../src/services/emotions.js')
    await expect(listEmotions('')).rejects.toThrow()
    await expect(listEmotions(null)).rejects.toThrow()
  })
})
