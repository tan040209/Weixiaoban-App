const cloud = require('wx-server-sdk')
const { startOfWeek } = require('../shared/dateRange.js')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

exports.main = async () => {
  const openid = cloud.getWXContext().OPENID
  const db = cloud.database()
  const weekStart = startOfWeek(new Date())

  const [meals, ratings, emotions, exercises] = await Promise.all([
    db.collection('meals').where({ openid }).get(),
    db.collection('mealRatings').where({ openid }).get(),
    db.collection('emotions').where({ openid }).get(),
    db.collection('exercises').where({ openid }).get()
  ])

  const rules = []

  const spicyMeals = meals.data.filter((m) => m.dishes?.some((d) => d.tags.includes('spicy')))
  if (spicyMeals.length > 0) {
    const spicyReflux = avg(ratings.data.filter((r) => spicyMeals.some((m) => m._id === r.mealId)).map((r) => r.scores.reflux))
    const otherReflux = avg(ratings.data.filter((r) => !spicyMeals.some((m) => m._id === r.mealId)).map((r) => r.scores.reflux))
    if (spicyReflux > otherReflux + 0.5) {
      rules.push({ factor: 'spicy', effect: `reflux+${(spicyReflux - otherReflux).toFixed(1)}`, confidence: 0.7 })
    }
  }

  const lowMoodDays = emotions.data.filter((e) => e.mood < 40)
  if (lowMoodDays.length > 2) {
    rules.push({ factor: 'stress', effect: '情绪偏低', confidence: 0.6 })
  }

  const walkRecords = exercises.data.filter((e) => e.type === 'walk')
  const walkDays = new Set(walkRecords.map((e) => new Date(e.recordedAt).toDateString()))
  if (walkDays.size >= 1) {
    const walkComfort = avg(ratings.data.filter((r) => walkDays.has(new Date(r.ratedAt || r.createdAt || r.recordedAt).toDateString())).map((r) => r.scores.comfort))
    rules.push({ factor: 'walk', effect: `comfort+${walkComfort.toFixed(1)}`, confidence: 0.7 })
  }

  const summary = rules.length
    ? '本周发现：' + rules.map((r) => `${r.factor} → ${r.effect}`).join('；')
    : '本周数据还不够，继续记录胃小伴更懂你~'

  return { weekStart, rules, summary }
}

function avg(arr) {
  if (arr.length === 0) return 0
  return arr.reduce((s, v) => s + v, 0) / arr.length
}
