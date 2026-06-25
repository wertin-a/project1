<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/api'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, DataLine, Delete, Star } from '@element-plus/icons-vue'

const router = useRouter()

/** 题目类型映射表 */
const typeLabel: Record<string, string> = { radio: '单选题', checkbox: '多选题', text: '填空题' }
const surveys = ref<any[]>([])  // 问卷列表
const loading = ref(true)       // 加载状态
const keyword = ref('')         // 搜索关键词
const total = ref(0)            // 总记录数
const page = ref(1)             // 当前页码
const detailDialogVisible = ref(false) // 问卷详情弹窗
const currentSurvey = ref<any>(null)   // 当前查看的问卷详情
const templateTitle = ref('')          // 设为模板时的名称

/** 加载问卷列表（支持关键词搜索） */
async function loadSurveys() {
  loading.value = true
  try {
    const result = await api.adminGetSurveys({ keyword: keyword.value || undefined, page: page.value, size: 10 })
    surveys.value = result.list
    total.value = result.total
  } catch { ElMessage.error('加载失败') }
  finally { loading.value = false }
}

onMounted(loadSurveys)

/** 搜索事件 */
function onSearch() {
  page.value = 1
  loadSurveys()
}

/** 删除问卷 */
async function deleteSurvey(id: number) {
  try {
    await ElMessageBox.confirm('确定要删除此问卷吗？', '警告', { type: 'warning' })
    await api.adminDeleteSurvey(id)
    ElMessage.success('已删除')
    loadSurveys()
  } catch { /* 用户取消 */ }
}

/** 发布问卷 */
async function publishSurvey(id: number) {
  try {
    await api.publishSurvey(id)
    ElMessage.success('已发布')
    loadSurveys()
  } catch (e: any) { ElMessage.error(e.message) }
}

/** 关闭问卷 */
async function closeSurvey(id: number) {
  try {
    await api.closeSurvey(id)
    ElMessage.success('已关闭')
    loadSurveys()
  } catch { ElMessage.error('操作失败') }
}

/** 打开详情弹窗 */
async function showDetail(row: any) {
  try {
    currentSurvey.value = await api.getSurveyById(row.id)
    templateTitle.value = currentSurvey.value.title
    detailDialogVisible.value = true
  } catch {
    ElMessage.error('加载问卷详情失败')
  }
}

/** 将当前问卷另存为模板 */
async function setAsTemplate() {
  if (!currentSurvey.value) return
  try {
    await api.createTemplateFromSurvey({
      title: templateTitle.value,
      description: currentSurvey.value.description,
      category: '',
      questions: (currentSurvey.value.questionList || []).map((q: any) => ({
        type: q.type?.toUpperCase(),
        title: q.title,
        required: q.required || false,
        options: (q.options || []).map((o: any) => ({
          label: typeof o === 'string' ? o : o.label,
          sortOrder: o.sortOrder || 0,
        })),
      })),
    })
    ElMessage.success('已设为模板')
    detailDialogVisible.value = false
  } catch (e: any) {
    ElMessage.error(e.message || '操作失败')
  }
}
</script>

<template>
  <div class="survey-management">
    <div class="page-header">
      <div>
        <h2>问卷管理</h2>
        <p>查看和管理所有问卷</p>
      </div>
      <div class="header-actions">
        <!-- 搜索框 -->
        <el-input
          v-model="keyword"
          placeholder="搜索问卷名称"
          clearable
          style="width:260px"
          @keyup.enter="onSearch"
          @clear="onSearch"
        >
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>
        <el-button type="primary" @click="onSearch">搜索</el-button>
      </div>
    </div>

    <div class="table-card">
      <el-table :data="surveys" v-loading="loading" stripe @row-click="showDetail" style="cursor:pointer">
        <el-table-column type="index" label="#" width="50" />
        <el-table-column prop="title" label="问卷名称" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="survey-name">{{ row.title }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="creator" label="发布者" width="120" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.creator?.username || '-' }}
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
        <el-table-column label="操作" width="300" fixed="right">
          <template #default="{ row }">
            <el-button size="small" text type="primary" @click.stop="router.push(`/admin/surveys/${row.id}/analysis`)">
              <el-icon><DataLine /></el-icon> 分析
            </el-button>
            <el-button v-if="row.status === 'draft'" size="small" text type="success" @click.stop="publishSurvey(row.id)">发布</el-button>
            <el-button v-if="row.status === 'published'" size="small" text type="warning" @click.stop="closeSurvey(row.id)">关闭</el-button>
            <el-button size="small" text type="danger" @click.stop="deleteSurvey(row.id)">
              <el-icon><Delete /></el-icon>
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="table-footer">
        <span class="total-info">共 {{ total }} 条记录</span>
        <el-pagination
          v-if="total > 10"
          v-model:current-page="page"
          :total="total"
          :page-size="10"
          layout="prev, pager, next"
          background
          small
          @current-change="loadSurveys"
        />
      </div>
    </div>

    <!-- 问卷详情弹窗（含设为模板功能） -->
    <el-dialog v-model="detailDialogVisible" title="问卷详情" width="700px" :close-on-click-modal="false">
      <template v-if="currentSurvey">
        <div style="margin-bottom:16px;font-size:14px;color:#64748b">
          <div><strong>标题：</strong>{{ currentSurvey.title }}</div>
          <div v-if="currentSurvey.description" style="margin-top:6px"><strong>说明：</strong>{{ currentSurvey.description }}</div>
          <div style="margin-top:6px"><strong>状态：</strong>
            <el-tag :type="currentSurvey.status === 'published' ? 'success' : currentSurvey.status === 'draft' ? 'warning' : 'info'" size="small" round>
              {{ currentSurvey.status === 'published' ? '已发布' : currentSurvey.status === 'draft' ? '草稿' : '已关闭' }}
            </el-tag>
          </div>
          <div style="margin-top:6px"><strong>题目数：</strong>{{ currentSurvey.questionList?.length || 0 }}</div>
        </div>
        <div v-if="currentSurvey.questionList?.length" style="margin-bottom:16px">
          <div style="font-weight:600;margin-bottom:8px;color:#334155">题目列表：</div>
          <div v-for="(q, idx) in currentSurvey.questionList" :key="q.id" style="padding:8px 10px;background:#faf5ff;border-radius:8px;margin-bottom:6px;font-size:13px;color:#475569">
            <div>
              <span style="color:#a78bfa;font-weight:600">{{ idx+1 }}.</span> {{ q.title }}
              <el-tag size="small" style="margin-left:8px">{{ typeLabel[q.type?.toLowerCase()] || q.type }}</el-tag>
            </div>
            <div v-if="q.options?.length" style="margin-top:4px;padding-left:18px;color:#94a3b8;font-size:12px">
              <span v-for="(opt, oi) in q.options" :key="oi">{{ oi > 0 ? '、' : '' }}{{ typeof opt === 'string' ? opt : opt.label }}</span>
            </div>
          </div>
        </div>
        <div style="margin-top:16px;padding-top:16px;border-top:1px solid #f3e8ff">
          <div style="display:flex;align-items:center;gap:12px">
            <span style="font-weight:600;color:#334155;white-space:nowrap">模板名称：</span>
            <el-input v-model="templateTitle" placeholder="请输入模板名称" style="flex:1" />
            <el-button type="primary" @click="setAsTemplate">
              <el-icon><Star /></el-icon> 设为模板
            </el-button>
          </div>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.survey-management {
  max-width: 1200px;
  animation: cardPop 0.5s ease-out;
}

@keyframes cardPop {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 20px;
  flex-wrap: wrap;
  gap: 12px;
}

.page-header h2 {
  margin: 0 0 4px;
  color: #334155;
  font-size: 20px;
  font-weight: 700;
}

.page-header p {
  margin: 0;
  color: #a78bfa;
  font-size: 14px;
}

.header-actions {
  display: flex;
  gap: 8px;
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
