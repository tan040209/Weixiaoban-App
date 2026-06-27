// 即时建议生成：每次记录后给出单条、当下、可执行的陪伴向建议
// 设计§七：结合"这顿饭 + 此刻情绪 + 当前症状"，语气温暖不指责
//   - context: meal/emotion/rating，分别对应记餐/记情绪/记评分后的入口
//   - dishTags: 餐食标签（spicy/oily/greasy...）
//   - mood: 0-100 情绪分，<40 视为偏低偏紧
//   - scores: ratings 四档评分（bloating/reflux/pain/comfort，0-3）
// 纯函数：同输入恒定输出，便于前端即时调用与单测
export function instantAdvice({ context, dishTags = [], mood = 50, scores = null }) {
  const spicy = dishTags.includes('spicy')
  const oily = dishTags.includes('oily') || dishTags.includes('greasy')
  const lowMood = mood < 40

  if (context === 'rating' && scores) {
    if (scores.reflux >= 2) return '今天反酸比平时重，避免马上躺下，已记下，周末看规律~'
    if (scores.bloating >= 2) return '今天胀气明显，餐后慢慢走走，少吃两口也好~'
    if (scores.pain >= 2) return '今天胃痛偏重，记下了，若持续请看医生，先暖暖胃~'
    return '记录完成，胃的感受你看得很清楚，继续保持~'
  }

  if (context === 'emotion' && lowMood) {
    return '这周压力偏高，试试 5 分钟腹式呼吸，胃也会放松些'
  }

  if (context === 'meal') {
    if (spicy && lowMood) return '这顿偏辣 + 今早情绪紧张，餐后散步 15 分钟，帮消化也缓压力~'
    if (spicy) return '这顿偏辣，餐后散步 15 分钟帮消化，注意别马上躺下~'
    if (oily) return '这顿偏油，多走几步助消化，下一顿清淡些胃更舒服~'
    if (lowMood) return '情绪偏紧，吃饭慢一点，餐后腹式呼吸 5 分钟放松下~'
    return '这顿看着舒心，慢点吃，胃会谢谢你~'
  }

  return '胃小伴在陪着你，记得按时吃饭~'
}
