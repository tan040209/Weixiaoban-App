import { defineStore } from 'pinia'
import { ref } from 'vue'
import { listMeals } from '../services/meals.js'
import { listEmotions } from '../services/emotions.js'
import { useUserStore } from './user.js'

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
    // 注：computeStreak 在 Task 25 才创建，Task 18 本步暂不接入 streak：
    // 去掉了 import { computeStreak } from '../utils/streak.js'
    // 与 user.setStreak(computeStreak(allDates, new Date())) 两行，待 Task 25 Step 5 加回。
  }

  return { recentMeals, recentEmotions, advice, refresh }
})
