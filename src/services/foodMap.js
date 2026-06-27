// 菜名 -> 胃部刺激标签 本地映射表（兜底/缓存）
// 标签 id 与 src/constants/labels.js 一致：spicy/oily/hot/cold/hard/raw/greasy
// 仅覆盖常见菜名，准确性"够用"即可；运行时可通过 addDishMapping 增补。

const DEFAULT_MAP = {
  '红烧肉': ['spicy', 'oily'],
  '番茄炒蛋': [],
  '紫菜蛋花汤': ['hot'],
  '麻辣火锅': ['spicy', 'oily'],
  '冰激凌': ['cold'],
  '生鱼片': ['raw', 'cold'],
  '炸鸡': ['oily', 'greasy'],
  '白粥': [],
  '凉拌黄瓜': ['cold']
}

const runtimeMap = {}

// 按菜名查询胃部刺激标签，未命中返回空数组
export function tagsForDish(name) {
  return runtimeMap[name] || DEFAULT_MAP[name] || []
}

// 运行时增补菜名->标签映射，覆盖同名默认映射
export function addDishMapping(name, tags) {
  runtimeMap[name] = tags
}

// 合并后的全部映射（默认 + 运行时增补），用于调试/导出
export function allMappings() {
  return { ...DEFAULT_MAP, ...runtimeMap }
}
