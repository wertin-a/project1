<!--
  SurveyChart.vue - 问卷数据概览图表组件
  使用 ECharts 渲染仪表盘（Gauge）图表，展示完成度和答卷数
-->
<script setup lang="ts">
import { ref, onMounted, watch, nextTick } from 'vue'
import * as echarts from 'echarts'

/** props: 统计概览数据（来自父组件） */
const props = defineProps<{
  stats: any
}>()

// ECharts 容器 DOM 引用
const chartContainer = ref<HTMLDivElement>()
// ECharts 实例缓存
let chartInstance: echarts.ECharts | null = null

/**
 * 渲染图表
 * - 第一个仪表盘展示完成度百分比
 * - 第二个仪表盘展示答卷总数
 */
function renderCharts() {
  nextTick(() => {
    if (!chartContainer.value) return
    // 初始化 ECharts 实例（复用已有的）
    if (!chartInstance) chartInstance = echarts.init(chartContainer.value)

    // 配置两个仪表盘图表
    const option = {
      grid: [
        { left: '3%', right: '55%', top: 40, height: 100 },
        { left: '3%', right: '55%', top: 200, height: 100 },
      ],
      series: [
        {
          name: '完成度',
          type: 'gauge',
          center: ['18%', '26%'],
          radius: '70%',
          startAngle: 210, endAngle: -30,
          min: 0, max: 100, splitNumber: 5,
          progress: {
            show: true, width: 10,
            itemStyle: { color: { type: 'linear', x: 0, y: 0, x2: 1, y2: 0, colorStops: [{ offset: 0, color: '#a78bfa' }, { offset: 1, color: '#c084fc' }] } },
          },
          axisLine: { lineStyle: { width: 10, color: [[1, '#f3e8ff']] } },
          axisTick: { show: false }, splitLine: { show: false }, axisLabel: { show: false },
          detail: { formatter: '{value}%', fontSize: 20, fontWeight: 700, color: '#7c3aed', offsetCenter: [0, '60%'] },
          title: { show: false },
          data: [{ value: props.stats.completionRate || 0 }],
        },
        {
          name: '答卷数',
          type: 'gauge',
          center: ['18%', '62%'],
          radius: '70%',
          startAngle: 210, endAngle: -30,
          min: 0, max: Math.max((props.stats.totalResponses || 0) * 2, 10), splitNumber: 5,
          progress: {
            show: true, width: 10,
            itemStyle: { color: { type: 'linear', x: 0, y: 0, x2: 1, y2: 0, colorStops: [{ offset: 0, color: '#f9a8d4' }, { offset: 1, color: '#f472b6' }] } },
          },
          axisLine: { lineStyle: { width: 10, color: [[1, '#f3e8ff']] } },
          axisTick: { show: false }, splitLine: { show: false }, axisLabel: { show: false },
          detail: { formatter: '{value}份', fontSize: 20, fontWeight: 700, color: '#db2777', offsetCenter: [0, '60%'] },
          title: { show: false },
          data: [{ value: props.stats.totalResponses || 0 }],
        },
      ],
    }

    chartInstance.setOption(option, true)
  })
}

// 组件挂载时渲染图表
onMounted(renderCharts)
// 数据变化时重新渲染
watch(() => props.stats, renderCharts, { deep: true })
</script>

<template>
  <div>
    <div class="chart-title">问卷数据概览</div>
    <!-- ECharts 渲染容器 -->
    <div ref="chartContainer" style="width:100%;height:360px"></div>
  </div>
</template>

<style scoped>
.chart-title { font-size: 16px; font-weight: 600; color: #334155; margin-bottom: 8px; }
</style>
