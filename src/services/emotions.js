// 情绪服务：情绪记录 CRUD（两通道）
// 设计§五：通道一·scheduled 定时打卡（mood 0-100 滑块 + 情境标签），
//           通道二·freeNote 随心记（文字+情绪/关键词提取）。
//           小程序阶段不接手环（App 阶段），本服务仅含前两通道。
// emotions 字段：channel(scheduled|freeNote)、mood(0-100)、tags[]、text(随心记文字|null)、recordedAt、openid
// 异常路径：listEmotions 缺 openid 由 db.listByOpenid 抛错；insertOne 真实云 SDK 异常向上抛出
import { insertOne, listByOpenid } from './db.js'

// 关键词→情境标签规则，供 freeNote 随心记自动提取 tags
const KEYWORD_RULES = [
  { tag: 'work',   words: ['加班', '工作', '项目', '老板', 'deadline'] },
  { tag: 'study',  words: ['考试', '复习', '作业', '论文'] },
  { tag: 'tired',  words: ['累', '疲惫', '困', '撑不住'] },
  { tag: 'sleep',  words: ['熬夜', '失眠', '没睡', '睡不够'] },
  { tag: 'people', words: ['吵架', '朋友', '家人', '同事', '领导', '人际'] },
  { tag: 'mood',   words: ['焦虑', '烦躁', '低落', '开心', '郁闷'] }
]

// 从随心记文字提取情境标签候选词（关键词命中即归该标签，去重）
export function extractKeywords(text) {
  if (!text) return []
  const found = new Set()
  for (const r of KEYWORD_RULES) {
    if (r.words.some((w) => text.includes(w))) found.add(r.tag)
  }
  return [...found]
}

// 多条情绪 mood 平均（四舍五入取整），空集返回中性 50（无基线时中性兜底）
export function avgMood(list) {
  if (!list || list.length === 0) return 50
  return Math.round(list.reduce((s, e) => s + e.mood, 0) / list.length)
}

// 新建情绪记录：channel 区分两通道；mood 钳制到 0-100；
// scheduled 由调用方传 tags，freeNote 缺省 tags 时自动从 text 提取（系统做关键词提取）
export async function createEmotion({ openid, channel, mood, tags, text }) {
  return insertOne('emotions', {
    openid,
    channel,
    mood: Math.max(0, Math.min(100, mood)),
    tags: tags || (channel === 'freeNote' ? extractKeywords(text) : []),
    text: text || null,
    recordedAt: new Date()
  })
}

// 按 openid 列表查询本人情绪记录，按 recordedAt 倒序（最新在前）
export async function listEmotions(openid) {
  return listByOpenid('emotions', openid, 'recordedAt', 'desc')
}
