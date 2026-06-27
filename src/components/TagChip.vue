<template>
  <view class="chip" :class="{ on: active }" @tap="$emit('toggle')">
    <text>{{ label }}</text>
  </view>
</template>
<script setup>
defineProps({ label: String, active: Boolean })
defineEmits(['toggle'])
</script>
<style scoped>
.chip { display:inline-flex; padding:8rpx 20rpx; border-radius:32rpx; background:#e5e7eb; color:#374151; font-size:26rpx; margin:6rpx; }
.chip.on { background:#16a34a; color:#fff; }
</style>
