import { defineStore } from 'pinia'
import { ref } from 'vue'
import { listMeals } from '../services/meals.js'
import { listEmotions } from '../services/emotions.js'
import { useUserStore } from './user.js'
import { computeStreak } from '../utils/streak.js'

export const useTodayStore = defineStore('today', () => {
  const recentMeals = ref([])
  const recentEmotions = ref([])
  const advice = ref('胃小伴在陪着你，记得按时吃饭~')

  async function refresh() {
    const user = useUserStore()
    if (!user.openid) return
    const [meals, emos] = await Promise.all([
      listMeals(user.openid), listEmotions(user.openid)
    ])
    recentMeals.value = meals.slice(0, 5)
    recentEmotions.value = emos.slice(0, 5)
    const allDates = [
      ...meals.map((m) => m.startedAt),
      ...emos.map((e) => e.recordedAt)
    ]
    user.setStreak(computeStreak(allDates, new Date()))
  }

  return { recentMeals, recentEmotions, advice, refresh }
})
