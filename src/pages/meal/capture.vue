<template>
  <view class="page">
    <view v-if="!fileID" class="picker" @tap="choose">
      <text>📷 拍照或选图</text>
    </view>
    <view v-else>
      <image :src="fileID" mode="aspectFill" class="img" />
      <view class="dishes">
        <view v-for="(d, i) in dishes" :key="i" class="dish">
          <text class="name">{{ d.name }}</text>
          <view class="tags">
            <TagChip v-for="t in allLabels" :key="t.id" :label="t.cn"
              :active="d.tags.includes(t.id)" @toggle="toggleTag(i, t.id)" />
          </view>
          <text class="del" @tap="dishes.splice(i,1)">删除</text>
        </view>
      </view>
      <button @tap="confirm">确认记录</button>
    </view>
  </view>
</template>
<script setup>
import { ref } from 'vue'
import { LABELS } from '../../constants/labels.js'
import { createMeal } from '../../services/meals.js'
import { instantAdvice } from '../../services/insights.js'
import { useUserStore } from '../../stores/user.js'
import { useTodayStore } from '../../stores/today.js'
import TagChip from '../../components/TagChip.vue'

const user = useUserStore()
const today = useTodayStore()
const allLabels = LABELS
const fileID = ref('')
const dishes = ref([])

function choose() {
  uni.chooseImage({
    count: 1, sourceType: ['album','camera'],
    success: async (res) => {
      const temp = res.tempFilePaths[0]
      const cloudPath = 'meals/' + Date.now() + '.jpg'
      const up = await wx.cloud.uploadFile({ cloudPath, filePath: temp })
      fileID.value = up.fileID
      await recognize()
    }
  })
}

async function recognize() {
  try {
    uni.showLoading({ title: '识别中…' })
    const res = await wx.cloud.callFunction({ name: 'recognizeMeal', data: { fileID: fileID.value } })
    dishes.value = res.result.dishes
    uni.hideLoading()
  } catch (e) {
    uni.hideLoading()
    uni.showToast({ title: '识别失败，请手动填', icon: 'none' })
    dishes.value = [{ name: '未知菜品', tags: [] }]
  }
}

function toggleTag(dishIndex, tagId) {
  const tags = dishes.value[dishIndex].tags
  const idx = tags.indexOf(tagId)
  if (idx >= 0) tags.splice(idx, 1); else tags.push(tagId)
}

async function confirm() {
  const mealType = guessMealType()
  await createMeal({
    openid: user.openid, mealType, startedAt: new Date(),
    fileID: fileID.value, dishes: dishes.value
  })
  today.advice = instantAdvice({ context: 'meal', dishTags: dishes.value.flatMap((d) => d.tags), mood: 50 })
  uni.showToast({ title: '已记录', icon: 'success' })
  setTimeout(() => uni.navigateBack(), 800)
}

function guessMealType() {
  const h = new Date().getHours()
  if (h < 10) return 'breakfast'
  if (h < 14) return 'lunch'
  if (h < 17) return 'snack'
  return 'dinner'
}
</script>
<style scoped>
.picker { margin:32rpx; padding:120rpx 0; text-align:center; background:#fff; border-radius:24rpx; color:#6b7280; }
.img { width:100%; height:360rpx; border-radius:20rpx; }
.dishes { margin:24rpx 0; }
.dish { background:#fff; border-radius:20rpx; padding:24rpx; margin:16rpx; }
.name { font-size:30rpx; font-weight:600; }
.tags { display:flex; flex-wrap:wrap; margin:12rpx 0; }
.del { color:#ef4444; font-size:24rpx; }
button { background:#16a34a; color:#fff; border-radius:40rpx; margin:24rpx; }
</style>
