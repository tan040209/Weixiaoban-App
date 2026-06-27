<template>
  <view class="wrap">
    <slider :value="modelValue" :min="0" :max="100" :step="1" activeColor="#16a34a"
      @change="(e) => $emit('update:modelValue', e.detail.value)" />
    <view class="labels"><text>低迷</text><text>平和</text><text>愉悦</text></view>
  </view>
</template>
<script setup>
defineProps({ modelValue: Number })
defineEmits(['update:modelValue'])
</script>
<style scoped>
.wrap { margin: 24rpx 0; }
.labels { display:flex; justify-content:space-between; color:#9ca3af; font-size:24rpx; }
</style>
