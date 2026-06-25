<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/api'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Edit, DataLine, Delete } from '@element-plus/icons-vue'

const router = useRouter()

const surveys = ref<any[]>([])  // 问卷列表数据
const loading = ref(true)       // 加载状态
const filterStatus = ref('')    // 状态筛选：全部/草稿/已发布/已关闭
const page = ref(1)             // 当前页码
const total = ref(0)            // 总记录数

/** 加载问卷列表（按筛选条件和分页） */
async function loadSurveys() {
  loading.value = true
  try {
    const result = await api.getSurveys({ status: filterStatus.value || undefined, page: page.value, pageSize: 10 })
    surveys.value = result.list
    total.value = result.total
  } catch {
    ElMessage.error('加载失败')
  } finally {
    loading.value = false
  }
}

onMounted(loadSurveys)

/** 切换状态筛选，重置到第一页 */
function handleFilter(val: string) {
  filterStatus.value = val
  page.value = 1
  loadSurveys()
}

/** 发布问卷 */
async function publishSurvey(id: number) {
  try {
    await api.publishSurvey(id)
    ElMessage.success('发布成功')
    loadSurveys()
  } catch (e: any) {
    ElMessage.error(e.message || '发布失败')
  }
}

/** 关闭问卷 */
async function closeSurvey(id: number) {
  try {
    await api.closeSurvey(id)
    ElMessage.success('已关闭')
    loadSurveys()
  } catch {
    ElMessage.error('操作失败')
  }
}

/** 删除问卷（含确认弹窗） */
async function deleteSurvey(id: number) {
  ElMessageBox.confirm('确定要删除此问卷吗？删除后不可恢复。', '确认删除', {
    type: 'warning',
    confirmButtonText: '确定删除',
    cancelButtonText: '取消',
  })
    .then(async () => {
      await api.deleteSurvey(id)
      ElMessage.success('删除成功')
      loadSurveys()
    })
    .catch(() => {})
}

</script>

<template>
  <div class="survey-list">
    <!-- 顶栏：筛选 + 创建按钮 -->
    <div class="page-toolbar">
      <div class="toolbar-left">
        <el-radio-group :model-value="filterStatus" @change="handleFilter" class="filter-group">
          <el-radio-button value="">全部</el-radio-button>
          <el-radio-button value="draft">草稿</el-radio-button>
          <el-radio-button value="published">已发布</el-radio-button>
          <el-radio-button value="closed">已关闭</el-radio-button>
        </el-radio-group>
      </div>
      <el-button type="primary" @click="router.push('/surveys/create')">
        <el-icon><Plus /></el-icon> 创建问卷
      </el-button>
    </div>

    <!-- 问卷表格 -->
    <div class="table-card">
      <el-table :data="surveys" v-loading="loading" stripe>
        <el-table-column type="index" label="#" width="50" />
        <el-table-column prop="title" label="问卷名称" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">
            <div class="survey-name">
              <span>{{ row.title }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-tag
              :type="row.status === 'published' ? 'success' : row.status === 'draft' ? 'warning' : 'info'"
              effect="light"
              round
              size="small"
            >
              {{ row.status === 'published' ? '已发布' : row.status === 'draft' ? '草稿' : '已关闭' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createAt" label="创建时间" width="170" />
        <el-table-column label="操作" width="310" fixed="right">
          <template #default="{ row }">
            <div class="action-btns">
              <el-button v-if="row.status !== 'draft'" size="small" text type="primary" @click="router.push(`/surveys/${row.id}/analysis`)">
                <el-icon><DataLine /></el-icon> 分析
              </el-button>
              <el-button v-if="row.status === 'draft'" size="small" text type="primary" @click="router.push(`/surveys/${row.id}/edit`)">
                <el-icon><Edit /></el-icon> 编辑
              </el-button>
              <el-button v-if="row.status === 'draft'" size="small" text type="success" @click="publishSurvey(row.id)">发布</el-button>
              <el-button v-if="row.status === 'published'" size="small" text type="warning" @click="closeSurvey(row.id)">关闭</el-button>
              <el-button size="small" text type="danger" @click="deleteSurvey(row.id)">
                <el-icon><Delete /></el-icon>
              </el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <div class="table-footer" v-if="total > 10">
        <span class="total-info">共 {{ total }} 条记录</span>
        <el-pagination
          v-model:current-page="page"
          :total="total"
          :page-size="10"
          layout="prev, pager, next"
          background
          small
          @current-change="loadSurveys"
        />
      </div>

      <el-empty v-if="!loading && surveys.length === 0" description="暂无问卷，点击上方按钮创建" :image-size="80" />
    </div>
  </div>
</template>

<style scoped>
.survey-list {
  max-width: 1200px;
  animation: cardPop 0.5s ease-out;
}

@keyframes cardPop {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}

.page-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  flex-wrap: wrap;
  gap: 12px;
}

.toolbar-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.filter-group .el-radio-button__original-radio:checked + .el-radio-button__inner {
  background: #7c3aed !important;
  border-color: #7c3aed !important;
  box-shadow: -1px 0 0 0 #7c3aed !important;
}

.table-card {
  background: #fff;
  border: 1px solid #f3e8ff;
  border-radius: 16px;
  padding: 4px;
  overflow: hidden;
}

.survey-name {
  font-weight: 500;
  color: #334155;
}

.action-btns {
  display: flex;
  align-items: center;
  gap: 2px;
  flex-wrap: nowrap;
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
