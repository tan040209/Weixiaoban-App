<template>
  <view class="page">
    <text class="title">此刻心情</text>
    <EmotionPicker v-model="mood" />
    <text class="title">情境标签（可多选）</text>
    <view class="tags">
      <TagChip v-for="t in tags" :key="t.id" :label="t.cn" :active="selected.includes(t.id)" @toggle="toggle(t.id)" />
    </view>
    <button @tap="submit">记录</button>
  </view>
</template>
<script setup>
import { ref } from 'vue'
import { EMOTION_TAGS } from '../../constants/emotionTags.js'
import { createEmotion } from '../../services/emotions.js'
import { instantAdvice } from '../../services/insights.js'
import { useUserStore } from '../../stores/user.js'
import { useTodayStore } from '../../stores/today.js'
import EmotionPicker from '../../components/EmotionPicker.vue'
import TagChip from '../../components/TagChip.vue'

const user = useUserStore()
const today = useTodayStore()
const tags = EMOTION_TAGS
const mood = ref(50)
const selected = ref([])
function toggle(id) { const i = selected.value.indexOf(id); if (i>=0) selected.value.splice(i,1); else selected.value.push(id) }
async function submit() {
  await createEmotion({ openid: user.openid, channel: 'scheduled', mood: mood.value, tags: selected.value })
  today.advice = instantAdvice({ context: 'emotion', mood: mood.value })
  uni.showToast({ title: '已记录', icon: 'success' })
  setTimeout(() => uni.navigateBack(), 800)
}
</script>
<style scoped>
.page { padding:24rpx; }
.title { display:block; font-size:28rpx; font-weight:600; color:#374151; margin:16rpx 0; }
.tags { display:flex; flex-wrap:wrap; }
button { background:#16a34a; color:#fff; border-radius:40rpx; margin-top:24rpx; }
</style>
