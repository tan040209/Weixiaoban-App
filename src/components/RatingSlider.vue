<template>
  <view class="row">
    <view class="title">{{ dim.cn }}</view>
    <view class="desc">{{ dim.desc }}</view>
    <view class="levels">
      <view
        v-for="(lv, i) in dim.levels"
        :key="i"
        class="lv"
        :class="{ sel: modelValue === i }"
        @tap="$emit('update:modelValue', i)"
      >{{ lv }}</view>
    </view>
  </view>
</template>
<script setup>
defineProps({ dim: Object, modelValue: Number })
defineEmits(['update:modelValue'])
</script>
<style scoped>
.row { margin-bottom: 32rpx; }
.title { font-size:30rpx; font-weight:600; color:#111827; }
.desc { font-size:24rpx; color:#6b7280; margin:6rpx 0 12rpx; }
.levels { display:flex; }
.lv { flex:1; text-align:center; padding:16rpx 0; background:#f3f4f6; color:#6b7280; font-size:26rpx; border:1rpx solid #e5e7eb; }
.lv.sel { background:#16a34a; color:#fff; border-color:#16a34a; }
</style>
