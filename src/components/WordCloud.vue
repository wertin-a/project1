<!--
  WordCloud.vue - 词云组件
  使用 ECharts 词云插件渲染文本数据的词频可视化
-->
<script setup lang="ts">
import { ref, onMounted, watch, nextTick } from 'vue'
import * as echarts from 'echarts'
import 'echarts-wordcloud'

/** props: 词云数据（包含词频列表） */
const props = defineProps<{
  data: any
}>()

// ECharts 容器 DOM 引用
const chartContainer = ref<HTMLDivElement>()
// ECharts 实例缓存
let chartInstance: echarts.ECharts | null = null

/**
 * 渲染词云
 * 支持两种数据格式：
 * 1. { words: [{ word, count }] }（数组格式）
 * 2. { word1: count1, word2: count2 }（对象格式）
 * 最多显示前 50 个高频词
 */
function renderWordCloud() {
  nextTick(() => {
    if (!chartContainer.value) return
    if (!chartInstance) chartInstance = echarts.init(chartContainer.value)

    // 统一转换为 { name, value } 格式
    let words: { name: string; value: number }[] = []
    if (Array.isArray(props.data?.words)) {
      words = props.data.words.map((w: any) => ({ name: w.word || w.name, value: w.count || w.value }))
    } else if (typeof props.data === 'object') {
      words = Object.entries(props.data).map(([name, value]) => ({ name, value: value as number }))
    }

    // 按词频排序并取前 50
    words = words.sort((a, b) => b.value - a.value).slice(0, 50)

    // 空数据时显示提示
    if (words.length === 0) {
      chartInstance?.clear()
      chartInstance?.setOption({
        title: { text: '暂无文本数据', left: 'center', top: 'center', textStyle: { color: '#94a3b8', fontSize: 14 } },
      })
      return
    }

    // 配置词云图表
    chartInstance.setOption({
      series: [{
        type: 'wordCloud',
        shape: 'circle',
        left: 'center', top: 'center',
        width: '90%', height: '85%',
        sizeRange: [12, 42],           // 字号范围
        rotationRange: [-20, 20],      // 旋转角度范围
        rotationStep: 10,
        gridSize: 6,
        drawOutOfBound: false,
        layoutAnimation: true,
        textStyle: {
          fontFamily: 'Microsoft YaHei',
          fontWeight: 'bold',
          color: () => {
            const colors = ['#a78bfa', '#f9a8d4', '#fcd34d', '#6ee7b7', '#93c5fd', '#c084fc', '#fdba74']
            return colors[Math.floor(Math.random() * colors.length)]
          },
        },
        emphasis: { textStyle: { color: '#1e293b', fontSize: 30 } },
        data: words,
      }],
    }, true)
  })
}

onMounted(renderWordCloud)
watch(() => props.data, renderWordCloud, { deep: true })
</script>

<template>
  <!-- 词云渲染容器 -->
  <div ref="chartContainer" style="width:100%;height:350px"></div>
</template>
