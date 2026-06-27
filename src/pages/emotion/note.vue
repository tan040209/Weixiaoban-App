<template>
  <view class="page">
    <textarea v-model="text" placeholder="随手写一笔此刻心情…" class="ta" />
    <text class="title">情绪强度</text>
    <EmotionPicker v-model="mood" />
    <button @tap="submit">记录</button>
  </view>
</template>
<script setup>
import { ref } from 'vue'
import { createEmotion } from '../../services/emotions.js'
import { instantAdvice } from '../../services/insights.js'
import { useUserStore } from '../../stores/user.js'
import { useTodayStore } from '../../stores/today.js'
import EmotionPicker from '../../components/EmotionPicker.vue'

const user = useUserStore()
const today = useTodayStore()
const text = ref('')
const mood = ref(50)

async function submit() {
  await createEmotion({ openid: user.openid, channel: 'freeNote', mood: mood.value, tags: [], text: text.value })
  today.advice = instantAdvice({ context: 'emotion', mood: mood.value })
  uni.showToast({ title: '已记录', icon: 'success' })
  setTimeout(() => uni.navigateBack(), 800)
}
</script>
<style scoped>
.page { padding:24rpx; }
.ta { width:100%; height:200rpx; background:#fff; border-radius:16rpx; padding:20rpx; font-size:28rpx; }
.title { display:block; font-size:28rpx; font-weight:600; color:#374151; margin:16rpx 0; }
button { background:#16a34a; color:#fff; border-radius:40rpx; margin-top:24rpx; }
</style>
