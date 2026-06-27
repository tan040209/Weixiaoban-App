describe('weeklyInsight', () => {
  let handler, dbMock

  beforeEach(() => {
    jest.resetModules()
    dbMock = { meals: [], ratings: [], emotions: [], exercises: [] }
    jest.doMock('wx-server-sdk', () => ({
      init: () => {},
      database: () => ({
        collection: (name) => ({
          where: () => ({ get: async () => ({ data: dbMock[name === 'mealRatings' ? 'ratings' : name] || [] }) })
        })
      }),
      getWXContext: () => ({ OPENID: 'o1' })
    }), { virtual: true })
    handler = require('../index.js')
  })

  it('? ? ???? ??', async () => {
    dbMock.meals = [
      { _id: 'm1', startedAt: new Date('2026-06-23T12:00:00+08:00'), dishes: [{ name:'麻辣火锅', tags:['spicy','oily'] }] },
      { _id: 'm2', startedAt: new Date('2026-06-24T12:00:00+08:00'), dishes: [{ name:'白粥', tags:[] }] }
    ]
    dbMock.ratings = [
      { mealId: 'm1', scores: { bloating:0, reflux:3, pain:0, comfort:0 } },
      { mealId: 'm2', scores: { bloating:0, reflux:0, pain:0, comfort:1 } }
    ]
    dbMock.emotions = [{ mood: 25, recordedAt: new Date('2026-06-23T08:00:00+08:00') }, { mood: 60, recordedAt: new Date('2026-06-24T08:00:00+08:00') }]
    dbMock.exercises = []
    const out = await handler.main({})
    expect(out.rules.some((r) => r.factor.includes('spicy'))).toBe(true)
    expect(out.summary.length).toBeGreaterThan(0)
  })

  it('散步多 → 舒适度 规律', async () => {
    dbMock.meals = [{ _id:'m1', startedAt: new Date('2026-06-23T12:00:00+08:00'), dishes:[] }]
    dbMock.ratings = [{ mealId:'m1', scores:{ bloating:0, reflux:0, pain:0, comfort:2 } }]
    dbMock.emotions = []
    dbMock.exercises = [{ type:'walk', durationMinutes:15, recordedAt: new Date('2026-06-23T13:00:00+08:00') }]
    const out = await handler.main({})
    expect(out.rules.some((r) => r.factor === 'walk')).toBe(true)
  })
})
