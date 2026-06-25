<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { api } from '@/api'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete, Star } from '@element-plus/icons-vue'

const templates = ref<any[]>([])  // 模板列表
const loading = ref(true)         // 加载状态
const total = ref(0)              // 总记录数
const page = ref(1)               // 当前页码

/** 加载模板列表 */
async function loadTemplates() {
  loading.value = true
  try {
    const result = await api.getTemplates(page.value, 10)
    templates.value = result.list
    total.value = result.total
  } catch {
    ElMessage.error('加载模板失败')
  } finally {
    loading.value = false
  }
}

onMounted(loadTemplates)

/** 删除模板（含确认弹窗） */
async function deleteTemplate(id: number) {
  try {
    await ElMessageBox.confirm('确定要删除此模板吗？', '警告', { type: 'warning' })
    await api.deleteTemplate(id)
    ElMessage.success('已删除')
    loadTemplates()
  } catch { /* 用户取消 */ }
}
</script>

<template>
  <div class="template-management">
    <div class="page-header">
      <div>
        <h2>模板管理</h2>
        <p>管理所有问卷模板</p>
      </div>
    </div>

    <div class="table-card">
      <el-table :data="templates" v-loading="loading" stripe>
        <el-table-column type="index" label="#" width="50" />
        <el-table-column prop="title" label="模板名称" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">
            <span style="display:flex;align-items:center;gap:6px">
              <el-icon color="#c084fc"><Star /></el-icon>
              {{ row.title }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="questionCount" label="题目数" width="80" align="center" />
        <el-table-column prop="useCount" label="使用次数" width="100" align="center" />
        <el-table-column prop="createAt" label="创建时间" width="170" />
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-button size="small" text type="danger" @click="deleteTemplate(row.id)">
              <el-icon><Delete /></el-icon>
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-empty v-if="!loading && templates.length === 0" description="暂无模板" :image-size="60" />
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
          @current-change="loadTemplates"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.template-management {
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

.table-card {
  background: #fff;
  border: 1px solid #f3e8ff;
  border-radius: 16px;
  padding: 4px;
  overflow: hidden;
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
