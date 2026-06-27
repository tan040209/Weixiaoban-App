<template>
  <view class="card">
    <view class="head">
      <text class="type">{{ mealTypeText }}</text>
      <text class="time">{{ timeText }}</text>
    </view>
    <view class="dishes">
      <text v-for="(d, i) in meal.dishes" :key="i" class="dish">{{ d.name }}</text>
    </view>
    <view class="tags">
      <text v-for="(t, i) in allTags" :key="i" class="tag">{{ t }}</text>
    </view>
    <view class="foot">
      <text v-if="rated" class="rated">已评分</text>
      <text v-else class="unrated" @tap="$emit('rate')">去评分 ›</text>
    </view>
  </view>
</template>
<script setup>
import { computed } from 'vue'
import { mealTypeLabel } from '../services/meals.js'
import { labelById } from '../constants/labels.js'

const props = defineProps({ meal: Object, rated: Boolean })
defineEmits(['rate'])

const mealTypeText = computed(() => mealTypeLabel(props.meal.mealType))
const timeText = computed(() => new Date(props.meal.startedAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }))
const allTags = computed(() => {
  const ids = [...new Set(props.meal.dishes?.flatMap((d) => d.tags) || [])]
  return ids.map((id) => labelById(id)?.cn).filter(Boolean)
})
</script>
<style scoped>
.card { background:#fff; border-radius:20rpx; padding:24rpx; margin:16rpx; }
.head { display:flex; justify-content:space-between; color:#6b7280; font-size:26rpx; }
.dishes { margin:12rpx 0; }
.dish { margin-right:16rpx; color:#111827; font-size:28rpx; }
.tags { display:flex; flex-wrap:wrap; }
.tag { background:#fef3c7; color:#92400e; font-size:22rpx; padding:4rpx 14rpx; border-radius:20rpx; margin:6rpx 6rpx 0 0; }
.foot { margin-top:16rpx; }
.rated { color:#16a34a; font-size:24rpx; }
.unrated { color:#2563eb; font-size:24rpx; }
</style>
