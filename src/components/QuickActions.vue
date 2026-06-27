<template>
  <view class="grid">
    <view class="item" @tap="go('/pages/meal/capture')"><text>🍽️ 记一餐</text></view>
    <view class="item" @tap="go('/pages/meal/rate')"><text>🫃 饭后感受</text></view>
    <view class="item" @tap="go('/pages/emotion/check')"><text>🌤️ 记心情</text></view>
    <view class="item" @tap="go('/pages/exercise/index')"><text>🚶 动一动</text></view>
  </view>
</template>
<script setup>
function go(url) { uni.navigateTo({ url }) }
</script>
<style scoped>
.grid { display:grid; grid-template-columns:1fr 1fr; gap:16rpx; margin:16rpx; }
.item { background:#fff; border-radius:20rpx; padding:36rpx 0; text-align:center; color:#111827; font-size:28rpx; }
</style>
