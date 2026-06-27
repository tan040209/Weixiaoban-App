export const LABELS = [
  { id: 'spicy',  cn: '偏辣' },
  { id: 'oily',   cn: '偏油' },
  { id: 'hot',    cn: '过烫' },
  { id: 'cold',   cn: '生冷' },
  { id: 'hard',   cn: '偏硬' },
  { id: 'raw',    cn: '生食' },
  { id: 'greasy', cn: '腻' }
]

export function labelById(id) {
  return LABELS.find((l) => l.id === id) || null
}

export function allLabelIds() {
  return LABELS.map((l) => l.id)
}
