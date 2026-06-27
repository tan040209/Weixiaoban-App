<template>
  <view class="page">
    <view class="head">
      <image :src="avatar || def" class="avatar" />
      <view class="info">
        <text class="name">{{ user.nickname || '胃小伴用户' }}</text>
        <text class="streak">已坚持 {{ user.streakDays }} 天</text>
      </view>
    </view>
    <view class="card">
      <text class="label">饭后评分提醒延迟（分钟）</text>
      <input type="number" v-model="delay" class="input" @blur="saveDelay" />
    </view>
    <view class="card">
      <text class="label">定时情绪打卡时间</text>
      <view class="times">
        <input type="text" v-model="reminder.morning" placeholder="08:00" class="ti" @blur="saveTimes" />
        <input type="text" v-model="reminder.noon" placeholder="12:30" class="ti" @blur="saveTimes" />
        <input type="text" v-model="reminder.evening" placeholder="20:00" class="ti" @blur="saveTimes" />
      </view>
    </view>
    <view class="card">
      <text class="label">手环连接</text>
      <text class="sub">小程序阶段暂未接入，App 阶段启用</text>
    </view>
    <view class="card">
      <text class="label">健康档案</text>
      <text class="sub">小程序阶段暂无危险信号标签，App 阶段接入</text>
    </view>
    <view class="card"><text class="label">关于与帮助</text><text class="sub">胃小伴 v0.1 · 生活方式陪伴，非医疗</text></view>
  </view>
</template>
<script setup>
import { ref, reactive } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useUserStore } from '../../stores/user.js'
import { getUserProfile, updateReminderTimes, updateRatingDelay } from '../../services/profile.js'

const user = useUserStore()
const avatar = ref('')
const def = '/static/avatar-default.png'
const delay = ref(90)
const reminder = reactive({ morning:'08:00', noon:'12:30', evening:'20:00' })

onShow(async () => {
  if (!user.openid) return
  const p = await getUserProfile(user.openid)
  if (p) {
    avatar.value = p.avatarUrl
    delay.value = p.ratingDelayMinutes || 90
    Object.assign(reminder, p.reminderTimes || {})
  }
})

async function saveDelay() {
  await updateRatingDelay(user.openid, Number(delay.value))
  uni.showToast({ title:'已保存', icon:'success' })
}
async function saveTimes() {
  await updateReminderTimes(user.openid, { ...reminder })
  uni.showToast({ title:'已保存', icon:'success' })
}
</script>
<style scoped>
.page { padding:24rpx; }
.head { display:flex; align-items:center; background:#fff; border-radius:24rpx; padding:24rpx; }
.avatar { width:96rpx; height:96rpx; border-radius:50%; background:#e5e7eb; }
.info { margin-left:24rpx; }
.name { font-size:32rpx; font-weight:600; }
.streak { display:block; color:#16a34a; font-size:24rpx; margin-top:6rpx; }
.card { background:#fff; border-radius:20rpx; padding:24rpx; margin-top:16rpx; }
.label { font-size:28rpx; font-weight:600; color:#374151; }
.sub { display:block; color:#9ca3af; font-size:24rpx; margin-top:8rpx; }
.input { background:#f3f4f6; border-radius:12rpx; padding:16rpx; margin-top:12rpx; }
.times { display:flex; gap:12rpx; margin-top:12rpx; }
.ti { flex:1; background:#f3f4f6; border-radius:12rpx; padding:16rpx; text-align:center; }
</style>
