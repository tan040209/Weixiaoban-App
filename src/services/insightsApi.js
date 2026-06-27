import { listByOpenid } from './db.js'
import { toDateKey } from '../utils/time.js'
import { averageScores } from './ratings.js'

export async function fetchWeeklyInsight() {
  const res = await wx.cloud.callFunction({ name: 'weeklyInsight', data: {} })
  return res.result
}

export async function fetchDailyComfortTrend(openid, days = 7) {
  const meals = await listByOpenid('meals', openid, 'startedAt', 'desc')
  const ratings = await listByOpenid('mealRatings', openid, 'ratedAt', 'desc')
  const ratingByMeal = new Map(ratings.map((r) => [r.mealId, r]))
  const byDay = {}
  for (const m of meals) {
    const r = ratingByMeal.get(m._id)
    if (!r) continue
    const key = toDateKey(new Date(m.startedAt))
    byDay[key] = byDay[key] || []
    byDay[key].push(r)
  }
  const categories = Object.keys(byDay).sort().slice(-days)
  const series = [{ name: '舒适度', data: categories.map((k) => Math.round(averageScores(byDay[k]).comfort * 33.3)) }]
  return { categories, series }
}
