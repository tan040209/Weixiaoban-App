<template>
  <view class="page">
    <view class="tip" v-if="prediction">预计管饱约 {{ prediction }} 小时（参考）</view>
    <RatingSlider v-for="d in dims" :key="d.id" :dim="d" v-model="scores[d.id]" />
    <view class="hunger">
      <text class="h">下一顿时感受（可选）</text>
      <view class="opts">
        <text v-for="o in hungerOpts" :key="o.v" class="opt" :class="{sel: hunger===o.v}" @tap="hunger=o.v">{{ o.t }}</text>
      </view>
    </view>
    <button @tap="submit">完成评分</button>
  </view>
</template>
<script setup>
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { DIMENSIONS } from '../../constants/dimensions.js'
import { saveRating } from '../../services/ratings.js'
import { instantAdvice } from '../../services/insights.js'
import { useUserStore } from '../../stores/user.js'
import { useTodayStore } from '../../stores/today.js'
import RatingSlider from '../../components/RatingSlider.vue'

const dims = DIMENSIONS
const user = useUserStore()
const today = useTodayStore()
const scores = ref({ bloating:0, reflux:0, pain:0, comfort:0 })
const hunger = ref(null)
const prediction = ref(null)
const hungerOpts = [{ v:'notHungry', t:'还不饿' }, { v:'justRight', t:'正好' }, { v:'overHungry', t:'饿过了' }]

let mealId = ''
onLoad((q) => {
  if (q.mealId) mealId = q.mealId
  if (q.prediction) prediction.value = Number(q.prediction)
})

async function submit() {
  await saveRating({ openid: user.openid, mealId, scores: scores.value, hungerBeforeNext: hunger.value })
  today.advice = instantAdvice({ context: 'rating', scores: scores.value })
  uni.showToast({ title: '已记录', icon: 'success' })
  setTimeout(() => uni.navigateBack(), 800)
}
</script>
<style scoped>
.page { padding:24rpx; }
.tip { background:#ecfdf5; color:#065f46; padding:16rpx; border-radius:16rpx; font-size:26rpx; margin-bottom:24rpx; }
.hunger { margin:24rpx 0; }
.h { color:#374151; font-size:28rpx; }
.opts { display:flex; margin-top:12rpx; }
.opt { flex:1; text-align:center; padding:16rpx 0; background:#f3f4f6; color:#6b7280; border:1rpx solid #e5e7eb; }
.opt.sel { background:#16a34a; color:#fff; }
button { background:#16a34a; color:#fff; border-radius:40rpx; }
</style>
