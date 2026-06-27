// 餐次服务：餐次 CRUD + 管饱时长计算
// 设计要点：吃饭时间属制度性安排，以"下一顿开始吃"为客观锚点
//   - 实际管饱时长 = 下一顿开始 - 上一顿开始（客观事件，不受饿不饿干扰）
//   - 记下一顿无前置条件（去掉卡点式"我饿了"）
//   - predictedFullHours 系统预计；偏差 = 实际 - 预测，供分析
//   - hungerBeforeNext 可选主观标注，不阻碍流程
// 异常路径：findOne 在文档不存在时真实云 SDK 会抛错（见 db.js）

import { insertOne, findOne, listByOpenid } from './db.js'

export const MEAL_TYPES = [
  { id: 'breakfast', cn: '早餐' },
  { id: 'lunch', cn: '午餐' },
  { id: 'dinner', cn: '晚餐' },
  { id: 'snack', cn: '加餐' }
]

export function mealTypeLabel(id) {
  return MEAL_TYPES.find((m) => m.id === id)?.cn || id
}

// 按胃刺激标签估算预计管饱时长（小时）
export function predictFullHours(tags) {
  let hours = 3.0
  if (tags.includes('oily')) hours += 0.5
  if (tags.includes('greasy')) hours += 0.5
  if (tags.includes('spicy')) hours += 0.3
  if (tags.includes('hot')) hours -= 0.2
  if (tags.includes('cold')) hours -= 0.2
  return Math.round(hours * 10) / 10
}

// 实际管饱时长 = 下一顿开始 - 上一顿开始（小时）
export function actualFullHours(prevStart, nextStart) {
  return (nextStart - prevStart) / 3600000
}

// 新建餐次：聚合 dishes 标签算 predictedFullHours，写入集合
export async function createMeal({ openid, mealType, startedAt, fileID, dishes, hungerBeforeNext }) {
  const allTags = (dishes || []).flatMap((d) => d.tags || [])
  const predicted = predictFullHours(allTags)
  return insertOne('meals', {
    openid,
    mealType,
    startedAt,
    predictedFullHours: predicted,
    fileID,
    dishes,
    hungerBeforeNext: hungerBeforeNext ?? null,
    createdAt: new Date()
  })
}

// 按 _id 查单餐次，不存在返回 null（兜底真实云 SDK 抛错）
export async function getMeal(id) {
  try {
    return await findOne('meals', id)
  } catch (e) {
    return null
  }
}

// 列出本人餐次，按开始吃时间倒序（最新在前）
export async function listMeals(openid) {
  return listByOpenid('meals', openid, 'startedAt', 'desc')
}
