// 饭后评分服务：rating CRUD + 评分聚合
// 设计要点（mealRatings 集合，按 mealId 关联 meals，一餐一条评分）
//   - scores 四档：bloating/reflux/pain/comfort，0无1轻2中3重
//   - hungerBeforeNext 可选：notHungry/justRight/overHungry/null
//   - ratedAt 为评分时刻
// 异常路径：where 查询在真实云 SDK 正常返回空数组；getRatingForMeal 对空/异常兜底返回 null
import { insertOne } from './db.js'
import { isValidScoreLevel } from '../utils/validators.js'

const DIMS = ['bloating', 'reflux', 'pain', 'comfort']

// 多条评分按维度取平均（保留两位小数），空列表返回全 0
export function averageScores(ratingList) {
  if (!ratingList || ratingList.length === 0) {
    return { bloating: 0, reflux: 0, pain: 0, comfort: 0 }
  }
  const sum = { bloating: 0, reflux: 0, pain: 0, comfort: 0 }
  for (const r of ratingList) {
    for (const d of DIMS) sum[d] += (r.scores && r.scores[d]) || 0
  }
  const out = {}
  for (const d of DIMS) out[d] = Math.round((sum[d] / ratingList.length) * 100) / 100
  return out
}

// 任一维度≥2 视为较重，供前端警示判定
export function isSevere(scores) {
  return DIMS.some((d) => (scores[d] || 0) >= 2)
}

// 新建评分：校验四档评分后写入 mealRatings（一餐一条由调用方约束）
export async function saveRating({ openid, mealId, scores, hungerBeforeNext }) {
  for (const d of DIMS) {
    if (!isValidScoreLevel(scores[d])) throw new Error('invalid score: ' + d)
  }
  return insertOne('mealRatings', {
    openid,
    mealId,
    scores,
    hungerBeforeNext: hungerBeforeNext ?? null,
    ratedAt: new Date()
  })
}

// 按 mealId 查该餐评分（关联 meals），无评分返回 null
// where 查询不在 db.js 导出，此处直接用 wx.cloud.database() 并兜底异常
export async function getRatingForMeal(mealId) {
  try {
    const res = await wx.cloud.database()
      .collection('mealRatings')
      .where({ mealId })
      .get()
    return (res && res.data && res.data[0]) || null
  } catch (e) {
    return null
  }
}
