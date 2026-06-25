<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/api'
import { ElMessage } from 'element-plus'
import { Edit } from '@element-plus/icons-vue'

const router = useRouter()

const publicSurveys = ref<any[]>([])    // 公开问卷列表
const assignedSurveys = ref<any[]>([])  // 指定问卷列表
const historySurveys = ref<any[]>([])   // 历史问卷（已提交）
const loading = ref(true)               // 加载状态
const submittedIds = ref<Set<number>>(new Set()) // 已提交的问卷 ID 集合，用于去重

const publicPage = ref(1)
const assignedPage = ref(1)
const historyPage = ref(1)
const pageSize = 10

/** 前端分页计算 */
const paginatedPublic = computed(() => publicSurveys.value.slice((publicPage.value - 1) * pageSize, publicPage.value * pageSize))
const paginatedAssigned = computed(() => assignedSurveys.value.slice((assignedPage.value - 1) * pageSize, assignedPage.value * pageSize))
const paginatedHistory = computed(() => historySurveys.value.slice((historyPage.value - 1) * pageSize, historyPage.value * pageSize))

/** 初始化：并行加载指定问卷和已提交问卷，区分公开/指定/历史三类 */
onMounted(async () => {
  try {
    const [assignedResult, submittedResult] = await Promise.all([
      api.getMyAssignedSurveys({ page: 1, size: 100 }),
      api.getMySubmittedSurveys({ page: 1, size: 100 }),
    ])

    submittedIds.value = new Set(submittedResult.records.map((s: any) => s.id))

    const active = assignedResult.records.filter((s: any) => {
      return !submittedIds.value.has(s.id)
    })

    publicSurveys.value = active.filter((s: any) => s.type === 'public')
    assignedSurveys.value = active.filter((s: any) => s.type === 'assigned')
    historySurveys.value = submittedResult.records
    publicPage.value = 1
    assignedPage.value = 1
    historyPage.value = 1
  } catch {
    ElMessage.error('加载数据失败')
  } finally {
    loading.value = false
  }
})

/** 获取未提交问卷的按钮状态：未填 -> 可填，已填且允许多次 -> 重新填写，已填不允许多次 -> 已填(禁用) */
function getButtonInfo(survey: any) {
  const responded = submittedIds.value.has(survey.id)
  if (!responded) {
    return { text: '填写', type: 'primary' as const, disabled: false }
  }
  if (survey.allowMultiSubmit === 1 || survey.allowMultiSubmit === '1') {
    return { text: '重新填写', type: 'primary' as const, disabled: false }
  }
  return { text: '已填写', type: 'info' as const, disabled: true }
}

/** 获取历史问卷的按钮状态：已关闭或不可重填 -> 无法填写 */
function getHistoryButtonInfo(survey: any) {
  const isClosed = survey.status === 'closed'
  const canResubmit = survey.allowMultiSubmit === 1 || survey.allowMultiSubmit === '1'
  if (isClosed || !canResubmit) {
    return { text: '无法填写', type: 'info' as const, disabled: true }
  }
  return { text: '重新填写', type: 'primary' as const, disabled: false }
}
</script>

<template>
  <div class="survey-browse" v-loading="loading">
    <!-- 公开问卷 -->
    <div class="section-block">
      <div class="section-header">
        <div>
          <h2>公开问卷 <span class="header-deco">✦</span></h2>
          <p>面向所有用户的公开问卷</p>
        </div>
        <el-tag type="primary" round>共 {{ publicSurveys.length }} 份</el-tag>
      </div>

      <div class="table-card">
        <el-table :data="paginatedPublic" stripe>
          <el-table-column type="index" label="#" width="50" />
          <el-table-column prop="title" label="问卷名称" min-width="160" show-overflow-tooltip>
            <template #default="{ row }">
              <div class="survey-title">{{ row.title }}</div>
            </template>
          </el-table-column>
          <el-table-column prop="description" label="问卷说明" min-width="200" show-overflow-tooltip>
            <template #default="{ row }">
              <span class="survey-desc">{{ row.description || '无' }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="createAt" label="创建时间" width="170" />
          <el-table-column label="操作" width="120" fixed="right">
            <template #default="{ row }">
              <el-button
                size="small"
                :type="getButtonInfo(row).type"
                round
                :disabled="getButtonInfo(row).disabled"
                @click="router.push(`/fill/${row.id}`)"
              >
                <el-icon><Edit /></el-icon> {{ getButtonInfo(row).text }}
              </el-button>
            </template>
          </el-table-column>
        </el-table>
        <div class="table-footer" v-if="publicSurveys.length > 10">
          <span class="total-info">共 {{ publicSurveys.length }} 份</span>
          <el-pagination
            v-model:current-page="publicPage"
            :total="publicSurveys.length"
            :page-size="pageSize"
            layout="prev, pager, next"
            background
            small
          />
        </div>
        <el-empty v-if="!loading && publicSurveys.length === 0" description="暂无公开问卷" :image-size="80" />
      </div>
    </div>

    <!-- 指定问卷 -->
    <div class="section-block">
      <div class="section-header">
        <div>
          <h2>指定问卷 <span class="header-deco">✧</span></h2>
          <p>仅限被指定的用户填写</p>
        </div>
        <el-tag type="primary" round>共 {{ assignedSurveys.length }} 份</el-tag>
      </div>

      <div class="table-card">
        <el-table :data="paginatedAssigned" stripe>
          <el-table-column type="index" label="#" width="50" />
          <el-table-column prop="title" label="问卷名称" min-width="160" show-overflow-tooltip>
            <template #default="{ row }">
              <div class="survey-title">{{ row.title }}</div>
            </template>
          </el-table-column>
          <el-table-column prop="description" label="问卷说明" min-width="200" show-overflow-tooltip>
            <template #default="{ row }">
              <span class="survey-desc">{{ row.description || '无' }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="createAt" label="创建时间" width="170" />
          <el-table-column label="操作" width="120" fixed="right">
            <template #default="{ row }">
              <el-button
                size="small"
                :type="getButtonInfo(row).type"
                round
                :disabled="getButtonInfo(row).disabled"
                @click="router.push(`/fill/${row.id}`)"
              >
                <el-icon><Edit /></el-icon> {{ getButtonInfo(row).text }}
              </el-button>
            </template>
          </el-table-column>
        </el-table>
        <div class="table-footer" v-if="assignedSurveys.length > 10">
          <span class="total-info">共 {{ assignedSurveys.length }} 份</span>
          <el-pagination
            v-model:current-page="assignedPage"
            :total="assignedSurveys.length"
            :page-size="pageSize"
            layout="prev, pager, next"
            background
            small
          />
        </div>
        <el-empty v-if="!loading && assignedSurveys.length === 0" description="暂无指定问卷" :image-size="80" />
      </div>
    </div>

    <!-- 历史问卷 -->
    <div class="section-block">
      <div class="section-header">
        <div>
          <h2>历史问卷 <span class="header-deco">◈</span></h2>
          <p>已填写或已关闭的问卷</p>
        </div>
        <el-tag type="default" round>共 {{ historySurveys.length }} 份</el-tag>
      </div>

      <div class="table-card">
        <el-table :data="paginatedHistory" stripe>
          <el-table-column type="index" label="#" width="50" />
          <el-table-column prop="title" label="问卷名称" min-width="160" show-overflow-tooltip>
            <template #default="{ row }">
              <div class="survey-title">{{ row.title }}</div>
            </template>
          </el-table-column>
          <el-table-column prop="description" label="问卷说明" min-width="200" show-overflow-tooltip>
            <template #default="{ row }">
              <span class="survey-desc">{{ row.description || '无' }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="createAt" label="创建时间" width="170" />
          <el-table-column label="操作" width="130" fixed="right">
            <template #default="{ row }">
              <el-button
                size="small"
                :type="getHistoryButtonInfo(row).type"
                round
                :disabled="getHistoryButtonInfo(row).disabled"
                @click="router.push(`/fill/${row.id}`)"
              >
                {{ getHistoryButtonInfo(row).text }}
              </el-button>
            </template>
          </el-table-column>
        </el-table>
        <div class="table-footer" v-if="historySurveys.length > 10">
          <span class="total-info">共 {{ historySurveys.length }} 份</span>
          <el-pagination
            v-model:current-page="historyPage"
            :total="historySurveys.length"
            :page-size="pageSize"
            layout="prev, pager, next"
            background
            small
          />
        </div>
        <el-empty v-if="!loading && historySurveys.length === 0" description="暂无历史问卷" :image-size="80" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.survey-browse {
  max-width: 1200px;
  animation: cardPop 0.5s ease-out;
}

@keyframes cardPop {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}

.section-block {
  margin-bottom: 28px;
}

.section-block:last-child {
  margin-bottom: 0;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16px;
}

.section-header h2 {
  margin: 0 0 4px;
  color: #334155;
  font-size: 18px;
  font-weight: 700;
}

.header-deco {
  color: #c084fc;
  font-size: 15px;
}

.section-header p {
  margin: 0;
  color: #a78bfa;
  font-size: 13px;
}

.table-card {
  background: #fff;
  border: 1px solid #f3e8ff;
  border-radius: 16px;
  padding: 4px;
  overflow: hidden;
}

.survey-title {
  font-weight: 500;
  color: #334155;
}

.survey-desc {
  color: #94a3b8;
  font-size: 13px;
}

.table-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 16px;
  padding: 0 12px 8px;
}

.total-info {
  color: #a78bfa;
  font-size: 13px;
}
</style>
