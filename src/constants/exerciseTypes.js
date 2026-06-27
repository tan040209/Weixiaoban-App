export const EXERCISE_TYPES = [
  { id: 'walk',      cn: '散步',     guided: true,  defaultMin: 15 },
  { id: 'breath',    cn: '腹式呼吸', guided: true,  defaultMin: 5 },
  { id: 'stretch',   cn: '温和拉伸', guided: true,  defaultMin: 8 },
  { id: 'jog',       cn: '慢跑',     guided: false, defaultMin: 20 },
  { id: 'yoga',      cn: '瑜伽',     guided: false, defaultMin: 20 },
  { id: 'bajinduan', cn: '八段锦',   guided: false, defaultMin: 10 },
  { id: 'free',      cn: '自由记录', guided: false, defaultMin: 10 }
]

export function exerciseById(id) {
  return EXERCISE_TYPES.find((e) => e.id === id) || null
}
