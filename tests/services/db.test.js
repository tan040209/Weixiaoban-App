import { describe, it, expect, beforeEach } from 'vitest'

// 内存型云数据库 mock：模拟 wx.cloud.database() 的 collection CRUD 语义
// doc(id).get() 在真实云 SDK 返回 { data: [doc] }，mock 对齐此结构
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
            get: async () => ({ data: [mem[id]].filter(Boolean) }),
            update: async ({ data }) => {
              mem[id] = { ...mem[id], ...data }
              return { stats: { updated: 1 } }
            },
            remove: async () => { delete mem[id]; return { stats: { removed: 1 } } }
          }),
          where: (cond) => {
            // 模拟 SDK Query：where 条件沿链累积，orderBy/get 时仍按 cond 过滤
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
                return {
                  get: async () => ({ data: sorted }),
                  update: async ({ data }) => {
                    filtered().forEach((r) => Object.assign(r, data))
                    return { stats: { updated: filtered().length } }
                  }
                }
              }
            }
          }
        })
      })
    }
  }
})

describe('db', () => {
  it('insert 拿到 _id 并能再查回', async () => {
    const { insertOne, findOne } = await import('../../src/services/db.js')
    const id = await insertOne('meals', { openid: 'o1', mealType: 'lunch' })
    const got = await findOne('meals', id)
    expect(got.mealType).toBe('lunch')
  })

  it('listByOpenid 按 openid 过滤', async () => {
    const { insertOne, listByOpenid } = await import('../../src/services/db.js')
    await insertOne('meals', { openid: 'o1', mealType: 'lunch' })
    await insertOne('meals', { openid: 'o2', mealType: 'lunch' })
    const list = await listByOpenid('meals', 'o1')
    expect(list.length).toBe(1)
    expect(list[0].openid).toBe('o1')
  })

  it('updateOne 修改字段后 findOne 读到新值', async () => {
    const { insertOne, updateOne, findOne } = await import('../../src/services/db.js')
    const id = await insertOne('meals', { openid: 'o1', mealType: 'lunch' })
    await updateOne('meals', id, { mealType: 'dinner' })
    const got = await findOne('meals', id)
    expect(got.mealType).toBe('dinner')
  })

  it('removeOne 后 findOne 返回 null', async () => {
    const { insertOne, removeOne, findOne } = await import('../../src/services/db.js')
    const id = await insertOne('meals', { openid: 'o1' })
    await removeOne('meals', id)
    const got = await findOne('meals', id)
    expect(got).toBeNull()
  })

  it('listByOpenid 不返回其他 openid 的记录', async () => {
    const { insertOne, listByOpenid } = await import('../../src/services/db.js')
    await insertOne('meals', { openid: 'o1', mealType: 'breakfast' })
    await insertOne('meals', { openid: 'o2', mealType: 'breakfast' })
    await insertOne('meals', { openid: 'o2', mealType: 'lunch' })
    const list = await listByOpenid('meals', 'o2')
    expect(list.length).toBe(2)
    expect(list.every((r) => r.openid === 'o2')).toBe(true)
  })
})