export const DIMENSIONS = [
  { id: 'bloating', cn: '胀气', desc: '肚子鼓、有气排不出、总觉得撑——这种"胀"的感觉',
    levels: ['无','轻','中','重'] },
  { id: 'reflux', cn: '反酸', desc: '胸口或喉咙有酸苦味往上涌、烧心的感觉（注意不是胃痛）',
    levels: ['无','轻','中','重'] },
  { id: 'pain', cn: '疼痛', desc: '胃部明显刺痛、隐痛或绞痛（持续不适，区别于胀）',
    levels: ['无','轻','中','重'] },
  { id: 'comfort', cn: '舒适度', desc: '对这顿饭整体的胃部感受打分',
    levels: ['无','轻','中','重'] }
]

export function dimensionById(id) {
  return DIMENSIONS.find((d) => d.id === id) || null
}
