<template>
  <view class="page">
    <view class="rec">💡 餐后建议散步 15 分钟，助消化；餐后 1 小时内避免剧烈运动</view>
    <view class="guided">
      <text class="title">精选引导</text>
      <view class="card" v-for="g in guided" :key="g.id" @tap="startGuided(g)">
        <image :src="g.gif" mode="aspectFit" class="gif" />
        <view class="info">
          <text class="name">{{ g.cn }}</text>
          <text class="min">{{ g.defaultMin }} 分钟</text>
          <text class="tip">{{ g.tip }}</text>
        </view>
      </view>
    </view>
    <view class="free">
      <text class="title">自由记录</text>
      <picker :range="typeNames" @change="onPickType">
        <text class="pick">类型：{{ curType?.cn || '请选择' }}</text>
      </picker>
      <view class="dur">
        <text>时长(分钟)</text>
        <input type="number" v-model="duration" class="input" />
      </view>
      <button @tap="submitFree">记录</button>
    </view>
  </view>
</template>
<script setup>
import { ref } from 'vue'
import { EXERCISE_TYPES, exerciseById } from '../../constants/exerciseTypes.js'
import { createExercise } from '../../services/exercises.js'
import { useUserStore } from '../../stores/user.js'

const user = useUserStore()
const guided = [
  { id:'walk', cn:'餐后散步', defaultMin:15, gif:'/static/walk.gif', tip:'餐后 1 小时内避免剧烈运动' },
  { id:'breath', cn:'腹式呼吸', defaultMin:5, gif:'/static/breath.gif', tip:'调节自主神经，缓压力型不适' },
  { id:'stretch', cn:'温和拉伸', defaultMin:8, gif:'/static/stretch.gif', tip:'舒缓久坐腹腔' }
]
const typeNames = EXERCISE_TYPES.map((t) => t.cn)
const curType = ref(null)
const duration = ref(10)

function onPickType(e) { curType.value = EXERCISE_TYPES[e.detail.value] }

async function startGuided(g) {
  const t = exerciseById(g.id)
  await createExercise({ openid: user.openid, type: g.id, durationMinutes: t.defaultMin, guided: true })
  uni.showToast({ title: `开始 ${g.cn}（动图引导）`, icon: 'none' })
}

async function submitFree() {
  if (!curType.value) { uni.showToast({ title:'请选类型', icon:'none' }); return }
  await createExercise({ openid: user.openid, type: curType.value.id, durationMinutes: Number(duration.value), guided: false })
  uni.showToast({ title: '已记录', icon: 'success' })
}
</script>
<style scoped>
.page { padding:24rpx; }
.rec { background:#ecfdf5; color:#065f46; padding:16rpx; border-radius:12rpx; font-size:26rpx; }
.title { display:block; font-size:28rpx; font-weight:600; color:#374151; margin:20rpx 0 12rpx; }
.card { display:flex; background:#fff; border-radius:20rpx; padding:20rpx; margin:12rpx 0; align-items:center; }
.gif { width:120rpx; height:120rpx; }
.info { margin-left:20rpx; }
.name { font-size:30rpx; font-weight:600; }
.min { display:block; color:#6b7280; font-size:24rpx; }
.tip { display:block; color:#9ca3af; font-size:22rpx; margin-top:6rpx; }
.pick { display:block; background:#fff; padding:20rpx; border-radius:12rpx; color:#374151; }
.dur { display:flex; align-items:center; margin:16rpx 0; gap:16rpx; }
.input { flex:1; background:#fff; border-radius:12rpx; padding:16rpx; }
button { background:#16a34a; color:#fff; border-radius:40rpx; }
</style>
