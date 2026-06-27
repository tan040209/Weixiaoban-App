<template>
  <view class="bar">
    <text class="hi">{{ greeting }}，{{ nickname || '胃小伴用户' }}</text>
    <text class="advice">{{ advice }}</text>
  </view>
</template>
<script setup>
import { computed } from 'vue'
defineProps({ nickname: String, advice: String })
const greeting = computed(() => {
  const h = new Date().getHours()
  if (h < 11) return '早上好'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
})
</script>
<style scoped>
.bar { background:linear-gradient(135deg,#16a34a,#22c55e); color:#fff; border-radius:24rpx; padding:32rpx; margin:16rpx; }
.hi { display:block; font-size:32rpx; font-weight:600; }
.advice { display:block; margin-top:12rpx; font-size:26rpx; opacity:.95; }
</style>
