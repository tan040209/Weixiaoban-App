<template>
  <view class="page">
    <text class="title">本周你的胃在意什么</text>
    <view class="rules" v-if="insight.rules && insight.rules.length">
      <view class="rule" v-for="(r, i) in insight.rules" :key="i">
        <text class="f">{{ r.factor }}</text>
        <text class="arrow">→</text>
        <text class="e">{{ r.effect }}</text>
      </view>
    </view>
    <text class="empty" v-else>{{ insight.summary || '正在生成本周洞察…' }}</text>
    <text class="summary" v-if="insight.summary && insight.rules.length">{{ insight.summary }}</text>

    <text class="title" style="margin-top:32rpx;">舒适度趋势</text>
    <TrendChart :categories="trend.categories" :series="trend.series" />

    <view class="history">
      <text class="title">历史记录</text>
      <MealCard v-for="m in meals" :key="m._id" :meal="m" :rated="false" />
    </view>
  </view>
</template>
<script setup>
import { ref, reactive } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { fetchWeeklyInsight, fetchDailyComfortTrend } from '../../services/insightsApi.js'
import { listMeals } from '../../services/meals.js'
import { useUserStore } from '../../stores/user.js'
import TrendChart from '../../components/TrendChart.vue'
import MealCard from '../../components/MealCard.vue'

const user = useUserStore()
const insight = reactive({ rules: [], summary: '' })
const trend = reactive({ categories: [], series: [] })
const meals = ref([])

onShow(async () => {
  if (!user.openid) return
  try {
    const r = await fetchWeeklyInsight()
    insight.rules = r.rules || []
    insight.summary = r.summary || ''
  } catch (e) {
    insight.summary = '本周数据生成中'
  }
  const t = await fetchDailyComfortTrend(user.openid)
  trend.categories = t.categories; trend.series = t.series
  meals.value = (await listMeals(user.openid)).slice(0, 10)
})
</script>
<style scoped>
.page { padding:24rpx; }
.title { display:block; font-size:30rpx; font-weight:600; color:#111827; margin:16rpx 0; }
.rules { background:#fff; border-radius:20rpx; padding:20rpx; }
.rule { display:flex; align-items:center; gap:16rpx; padding:12rpx 0; border-bottom:1rpx solid #f3f4f6; }
.f { color:#b91c1c; font-weight:600; }
.e { color:#374151; }
.empty { color:#9ca3af; font-size:26rpx; }
.summary { display:block; margin-top:16rpx; color:#4b5563; font-size:26rpx; }
.history { margin-top:24rpx; }
</style>
