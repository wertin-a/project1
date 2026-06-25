<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { api } from '@/api'
import { ElMessage } from 'element-plus'
import * as echarts from 'echarts'
import SurveyChart from '@/components/SurveyChart.vue'
import WordCloud from '@/components/WordCloud.vue'
import { ArrowLeft } from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const surveyId = Number(route.params.id) // 从路由参数获取问卷 ID

const survey = ref<any>(null)              // 问卷基本信息
const overview = ref<any>(null)            // 统计数据概览
const questionAnalysis = ref<any>(null)    // 逐题分析数据
const wordCloud = ref<any>(null)           // 词云数据
const responses = ref<any[]>([])           // 答卷列表
const totalResponses = ref(0)              // 答卷总数
const responsePage = ref(1)                // 答卷分页页码
const loading = ref(true)                  // 页面加载状态
const detailDialogVisible = ref(false)     // 答卷详情弹窗
const currentDetail = ref<any>(null)       // 当前查看的答卷详情
const detailLoading = ref(false)           // 详情加载中

/** 初始化：并行加载所有分析数据 */
onMounted(async () => {
  try {
    const [s, ov, qa, wc, res] = await Promise.all([
      api.getSurveyById(surveyId),
      api.getSurveyOverview(surveyId),
      api.getQuestionAnalysis(surveyId),
      api.getWordCloud(surveyId),
      api.getAnalysisResponses(surveyId, 1, 10),
    ])
    survey.value = s
    overview.value = ov
    questionAnalysis.value = qa
    wordCloud.value = wc
    responses.value = res.records
    totalResponses.value = res.total
    responsePage.value = 1
    await nextTick()
    setTimeout(renderQuestionCharts, 200) // 等待 DOM 渲染后绘制图表
  } catch {
    ElMessage.error('加载分析数据失败')
  } finally {
    loading.value = false
  }
})

/** 遍历每道选择题，使用 ECharts 绘制环形饼图 */
function renderQuestionCharts() {
  if (!questionAnalysis.value?.questions) return
  questionAnalysis.value.questions.forEach((qs: any, idx: number) => {
    const el = document.getElementById(`qchart-${idx}`)
    if (!el || !qs.statistics?.options) return
    const chart = echarts.init(el)
    const data = qs.statistics.options.map((o: any) => ({ name: o.label, value: o.count }))
    chart.setOption({
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      color: ['#a78bfa', '#f9a8d4', '#fcd34d', '#6ee7b7', '#93c5fd', '#c084fc', '#fdba74', '#f472b6'],
      series: [{
        type: 'pie',
        radius: ['42%', '68%'],
        avoidLabelOverlap: true,
        itemStyle: {
          borderRadius: 4,
          borderColor: '#fff',
          borderWidth: 2,
        },
        label: {
          formatter: '{b}\n{d}%',
          fontSize: 12,
          color: '#64748b',
        },
        labelLine: { length: 10, length2: 14 },
        data,
      }],
    })
  })
}

/** 加载答卷列表（分页切换时调用） */
async function loadResponses() {
  try {
    const res = await api.getAnalysisResponses(surveyId, responsePage.value, 10)
    responses.value = res.records
    totalResponses.value = res.total
  } catch {
    ElMessage.error('加载答卷列表失败')
  }
}

/** 查看某份答卷的详细内容 */
async function viewDetail(responseId: number) {
  detailLoading.value = true
  try {
    currentDetail.value = await api.getResponseDetail(surveyId, responseId)
    detailDialogVisible.value = true
  } catch {
    ElMessage.error('加载答卷详情失败')
  } finally {
    detailLoading.value = false
  }
}

</script>

<template>
  <div class="survey-analysis" v-loading="loading">
    <template v-if="survey && overview">
      <!-- 顶部信息：返回按钮、标题、统计卡片（总答卷数/完成度/平均用时） -->
      <div class="analysis-header">
        <div class="header-top">
          <div class="header-text">
            <el-button text size="small" class="back-btn" @click="router.push(userStore.isAdmin ? '/admin/surveys' : '/surveys')">
              <el-icon><ArrowLeft /></el-icon> 返回
            </el-button>
            <h2>{{ survey.title }}</h2>
            <p class="desc" v-if="survey.description">{{ survey.description }}</p>
          </div>
        </div>
        <div class="stats-row">
          <div class="stat-card">
            <div class="stat-icon" style="background: linear-gradient(135deg, #eef2ff, #e0e7ff); color: #4f46e5;">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="22" height="22">
                <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" />
                <rect x="9" y="3" width="6" height="4" rx="1" />
              </svg>
            </div>
            <div class="stat-body">
              <span class="stat-value">{{ overview.totalResponses }}</span>
              <span class="stat-label">总答卷数</span>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background: linear-gradient(135deg, #ecfdf5, #d1fae5); color: #059669;">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="22" height="22">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
            </div>
            <div class="stat-body">
              <span class="stat-value">{{ overview.completionRate }}%</span>
              <span class="stat-label">完成度</span>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background: linear-gradient(135deg, #fef3c7, #fde68a); color: #d97706;">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="22" height="22">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
            <div class="stat-body">
              <span class="stat-value">{{ overview.averageDuration ? overview.averageDuration + 's' : '-' }}</span>
              <span class="stat-label">平均用时</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 仪表盘图表（完成率 + 总答卷数） -->
      <div class="chart-card">
        <SurveyChart :stats="overview" />
      </div>

      <!-- 词云 -->
      <div class="chart-card" v-if="wordCloud?.words?.length">
        <div class="card-label">关键词词云</div>
        <WordCloud :data="wordCloud" />
      </div>

      <!-- 逐题分析（含环形图 + 选项统计表） -->
      <div class="chart-card" v-if="questionAnalysis?.questions">
        <div class="card-label">逐题分析</div>
        <div v-for="(qs, idx) in questionAnalysis.questions" :key="qs.questionId" class="question-analysis-item">
          <h4>{{ idx + 1 }}. {{ qs.questionTitle }} <span class="answer-count">（{{ qs.totalAnswers }} 回答）</span></h4>
          <div v-if="qs.statistics?.options">
            <div :id="`qchart-${idx}`" style="width:100%;height:280px"></div>
            <el-table :data="qs.statistics.options.map((o: any) => ({ option: o.label, count: o.count, pct: o.percentage }))" size="small" class="option-table">
              <el-table-column prop="option" label="选项" />
              <el-table-column prop="count" label="选择次数" width="110" align="center" />
              <el-table-column prop="pct" label="占比" width="100" align="center">
                <template #default="{ row }">{{ row.pct }}%</template>
              </el-table-column>
            </el-table>
          </div>
          <div v-if="qs.statistics?.wordCloud" class="text-answers">
            <el-tag v-for="(text, ti) in qs.statistics.wordCloud.split(',').slice(0, 10)" :key="ti" class="text-tag" effect="plain" type="primary">{{ text }}</el-tag>
          </div>
        </div>
      </div>

      <!-- 答卷列表 -->
      <div class="chart-card">
        <div class="card-label">答卷详情（{{ totalResponses }}份）</div>
        <el-table :data="responses" stripe size="small" @row-click="(row: any) => viewDetail(row.id)" style="cursor:pointer">
          <el-table-column type="index" label="#" width="50" />
          <el-table-column prop="respondent" label="填写人" width="100" />
          <el-table-column prop="submittedAt" label="提交时间" width="170" />
          <el-table-column prop="duration" label="用时" width="100" align="center">
            <template #default="{ row }">{{ row.duration }}秒</template>
          </el-table-column>
        </el-table>
        <div class="table-footer" v-if="totalResponses > 10">
          <span class="total-info">共 {{ totalResponses }} 条记录</span>
          <el-pagination
            v-model:current-page="responsePage"
            :total="totalResponses"
            :page-size="10"
            layout="prev, pager, next"
            background
            small
            @current-change="loadResponses"
          />
        </div>
        <el-empty v-if="responses.length === 0" description="暂无答卷数据" :image-size="60" />

      <!-- 答卷详情弹窗 -->
      <el-dialog v-model="detailDialogVisible" title="答卷详情" width="640px" :close-on-click-modal="false">
        <div v-loading="detailLoading">
          <template v-if="currentDetail">
            <div style="margin-bottom:16px;color:#64748b;font-size:14px">
              <span>填写人：{{ currentDetail.respondent }}</span>
              <span style="margin-left:24px">提交时间：{{ currentDetail.submittedAt }}</span>
              <span style="margin-left:24px">用时：{{ currentDetail.duration }}秒</span>
            </div>
            <el-table :data="currentDetail.answers || []" stripe size="small">
              <el-table-column label="题目" min-width="200">
                <template #default="{ row }">{{ row.questionTitle }}</template>
              </el-table-column>
              <el-table-column label="回答" min-width="160">
                <template #default="{ row }">{{ ['radio', 'checkbox'].includes(row.questionType?.toLowerCase()) && row.label ? row.label : row.value }}</template>
              </el-table-column>
            </el-table>
          </template>
        </div>
      </el-dialog>
      </div>
    </template>
  </div>
</template>

<style scoped>
.survey-analysis {
  max-width: 1000px;
  margin: 0 auto;
  animation: cardPop 0.5s ease-out;
}

@keyframes cardPop {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}

.analysis-header {
  background: #fff;
  border: 1px solid #f3e8ff;
  border-radius: 16px;
  padding: 24px;
  margin-bottom: 20px;
}

.header-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 20px;
}

.back-btn {
  margin-bottom: 6px;
  padding: 4px 0 !important;
  color: #a78bfa !important;
}

.header-text h2 {
  margin: 0 0 4px;
  font-size: 20px;
  font-weight: 700;
  color: #334155;
}

.header-text .desc {
  margin: 0;
  color: #a78bfa;
  font-size: 14px;
}

.stats-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 14px;
  background: #faf5ff;
  border: 1px solid #f3e8ff;
  border-radius: 14px;
  padding: 16px;
}

.stat-icon {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.stat-body {
  display: flex;
  flex-direction: column;
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
  color: #334155;
  line-height: 1.2;
}

.stat-label {
  color: #a78bfa;
  font-size: 13px;
  margin-top: 2px;
}

.chart-card {
  background: #fff;
  border: 1px solid #f3e8ff;
  border-radius: 16px;
  padding: 24px;
  margin-bottom: 20px;
}

.card-label {
  font-size: 16px;
  font-weight: 600;
  color: #334155;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #f3e8ff;
}

.question-analysis-item {
  padding: 20px 0;
  border-bottom: 1px solid #faf5ff;
}

.question-analysis-item:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.question-analysis-item h4 {
  margin: 0 0 14px;
  color: #334155;
  font-size: 15px;
}

.answer-count {
  color: #a78bfa;
  font-weight: 400;
  font-size: 13px;
}

.option-table {
  margin-top: 10px;
}

.text-answers {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}

.text-tag {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}

.table-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 16px;
  padding: 0 4px 8px;
}

.total-info {
  color: #a78bfa;
  font-size: 13px;
}
</style>
