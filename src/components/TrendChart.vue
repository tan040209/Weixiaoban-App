<template>
  <view class="chart"><canvas canvas-id="trend" id="trend" class="cv" @touchstart="touch" /></view>
</template>
<script setup>
import { onMounted, watch } from 'vue'
import uCharts from '@qiun/ucharts'

const props = defineProps({ categories: Array, series: Array })

let chart = null
function render() {
  if (!props.categories?.length) return
  const ctx = uni.createCanvasContext('trend')
  chart = new uCharts({
    type: 'line', context: ctx, width: 320, height: 200,
    categories: props.categories, series: props.series,
    legend: { show: true }, xAxis: { disableGrid: true }, yAxis: { gridType: 'dash' }
  })
}
function touch(e) { chart && chart.touchLegend(e) }
onMounted(render)
watch(() => [props.categories, props.series], render)
</script>
<style scoped>
.cv { width: 640rpx; height: 400rpx; }
</style>
