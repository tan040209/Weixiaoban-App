<template>
  <view class="page">
    <GreetingBar :nickname="user.nickname" :advice="today.advice" />
    <QuickActions />
    <view class="section">
      <text class="title">最近餐次</text>
      <MealCard v-for="m in today.recentMeals" :key="m._id" :meal="m" :rated="!!m.rated" @rate="goRate(m)" />
      <text v-if="today.recentMeals.length === 0" class="empty">还没有记录，点「记一餐」开始吧~</text>
    </view>
  </view>
</template>
<script setup>
import { onShow } from '@dcloudio/uni-app'
import { useUserStore } from '../../stores/user.js'
import { useTodayStore } from '../../stores/today.js'
import GreetingBar from '../../components/GreetingBar.vue'
import QuickActions from '../../components/QuickActions.vue'
import MealCard from '../../components/MealCard.vue'

const user = useUserStore()
const today = useTodayStore()

onShow(async () => {
  if (!user.openid) await user.ensureLogin({ nickname: '胃小伴用户', avatarUrl: '' })
  await today.refresh()
})

function goRate(m) {
  uni.navigateTo({ url: '/pages/meal/rate?mealId=' + m._id + '&prediction=' + (m.predictedFullHours || '') })
}
</script>
<style scoped>
.page { padding-bottom: 40rpx; }
.section { margin: 16rpx; }
.title { font-size:28rpx; font-weight:600; color:#374151; margin:16rpx 8rpx; }
.empty { color:#9ca3af; font-size:26rpx; display:block; text-align:center; margin-top:40rpx; }
</style>
