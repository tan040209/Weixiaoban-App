// 运动服务：运动记录 CRUD（精选引导 + 自由记录）
// 设计§六：运动模块独立成 Tab，精选胃部专属引导（散步/腹式呼吸/温和拉伸）
//   + 自由记录（散步/慢跑/瑜伽/八段锦/自由），运动作为第四变量纳入四维关联分析。
// exercises 字段：type、durationMinutes、guided(是否用引导)、note(可选)、recordedAt、openid
// 复用 exerciseTypes.js 的 EXERCISE_TYPES / exerciseById；guided 由类型枚举自动推导，无需调用方手传
// 异常路径：getExercise 对 findOne 文档不存在抛错做 try/catch 兜底返回 null（参考 meals.getMeal）

import { insertOne, findOne, listByOpenid } from './db.js'
import { EXERCISE_TYPES, exerciseById } from '../constants/exerciseTypes.js'

// 复用导出，供页面直接引用运动类型枚举与中文名/默认时长
export { EXERCISE_TYPES, exerciseById }

// 运动类型中文名，未知类型回退原值
export function exerciseLabel(id) {
  return exerciseById(id)?.cn || id
}

// 是否引导型运动（复用枚举 guided 标记），未知类型视为非引导
export function isGuided(id) {
  return exerciseById(id)?.guided === true
}

// 新建运动记录：校验 type 在枚举内、durationMinutes 为正数，guided 由类型自动推导
export async function createExercise({ openid, type, durationMinutes, note }) {
  if (!exerciseById(type)) {
    throw new Error('invalid exercise type: ' + type)
  }
  if (typeof durationMinutes !== 'number' || !Number.isFinite(durationMinutes) || durationMinutes <= 0) {
    throw new Error('durationMinutes must be a positive number')
  }
  return insertOne('exercises', {
    openid,
    type,
    durationMinutes,
    guided: isGuided(type),
    note: note || null,
    recordedAt: new Date()
  })
}

// 按 _id 查单条运动记录，不存在返回 null（兜底真实云 SDK 抛错）
export async function getExercise(id) {
  try {
    return await findOne('exercises', id)
  } catch (e) {
    return null
  }
}


// 多条运动记录时长求和（分钟），供统计/洞察用
export function totalMinutes(list) {
  return (list || []).reduce((s, e) => s + (e.durationMinutes || 0), 0)
}

// 场景化推荐：根据场景返回推荐运动类型（设计§六场景化推荐）
// after-meal→散步助消化, stress→腹式呼吸缓压力, sedentary→温和拉伸舒缓久坐
export function recommendByTime(scene) {
  const map = { 'after-meal': 'walk', 'stress': 'breath', 'sedentary': 'stretch' }
  return map[scene] || 'walk'
}

// 按 openid 列出本人运动记录，按 recordedAt 倒序（最新在前）
export async function listExercises(openid) {
  return listByOpenid('exercises', openid, 'recordedAt', 'desc')
}