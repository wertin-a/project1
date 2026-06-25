<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { api } from '@/api'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Delete } from '@element-plus/icons-vue'

const users = ref<any[]>([])   // 用户列表
const loading = ref(true)      // 加载状态
const keyword = ref('')        // 搜索关键词
const total = ref(0)           // 总记录数
const page = ref(1)            // 当前页码

/** 筛选出普通用户（非管理员） */
const regularUsers = computed(() => users.value.filter(u => u.role !== 'admin'))
/** 筛选出管理员 */
const adminUsers = computed(() => users.value.filter(u => u.role === 'admin'))

/** 加载用户列表（支持关键词搜索） */
async function loadUsers() {
  loading.value = true
  try {
    const result = await api.adminGetUsers({ keyword: keyword.value || undefined, page: page.value, size: 10 })
    users.value = result.list.map((u: any) => ({ ...u, role: u.role?.toLowerCase() }))
    total.value = result.total
  } catch { ElMessage.error('加载失败') }
  finally { loading.value = false }
}

onMounted(loadUsers)

/** 搜索事件 */
function onSearch() {
  page.value = 1
  loadUsers()
}

/** 切换用户启用/禁用状态 */
async function toggleStatus(user: any) {
  const newStatus = user.status === 0 ? 'DISABLED' : 'ACTIVE'
  const label = newStatus === 'DISABLED' ? '禁用' : '启用'
  try {
    await ElMessageBox.confirm(`确定要${label}用户「${user.username}」吗？`, '提示', { type: 'warning' })
    await api.adminUpdateUserStatus(user.id, newStatus)
    ElMessage.success(`已${label}`)
    loadUsers()
  } catch { /* 取消 */ }
}

/** 删除用户 */
async function deleteUser(user: any) {
  try {
    await ElMessageBox.confirm(`确定要删除用户「${user.username}」吗？此操作不可恢复。`, '警告', { type: 'warning' })
    await api.adminDeleteUser(user.id)
    ElMessage.success('已删除')
    loadUsers()
  } catch { /* 取消 */ }
}
</script>

<template>
  <div class="user-management">
    <div class="page-header">
      <div>
        <h2>用户管理</h2>
        <p>查看和管理所有用户</p>
      </div>
      <div class="header-actions">
        <el-input
          v-model="keyword"
          placeholder="搜索用户名/手机号"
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

    <!-- 管理员列表 -->
    <div class="section-block">
      <div class="section-header">
        <div>
          <h3>管理员</h3>
          <p>系统管理员账号</p>
        </div>
        <el-tag type="danger" round>共 {{ adminUsers.length }} 人</el-tag>
      </div>
      <div class="table-card">
        <el-table :data="adminUsers" v-loading="loading" stripe>
          <el-table-column type="index" label="#" width="50" />
          <el-table-column prop="username" label="用户名" min-width="120" show-overflow-tooltip />
          <el-table-column prop="phone" label="手机号" width="130" />
          <el-table-column prop="email" label="邮箱" min-width="160" show-overflow-tooltip />
          <el-table-column prop="status" label="状态" width="80" align="center">
            <template #default="{ row }">
              <el-tag :type="row.status === 0 ? 'success' : 'danger'" effect="light" round size="small">
                {{ row.status === 0 ? '正常' : '禁用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="createAt" label="注册时间" width="170" />
        </el-table>
        <el-empty v-if="!loading && adminUsers.length === 0" description="暂无管理员" :image-size="60" />
      </div>
    </div>

    <!-- 普通用户列表 -->
    <div class="section-block">
      <div class="section-header">
        <div>
          <h3>普通用户</h3>
          <p>平台注册用户</p>
        </div>
        <el-tag type="primary" round>共 {{ regularUsers.length }} 人</el-tag>
      </div>
      <div class="table-card">
        <el-table :data="regularUsers" v-loading="loading" stripe>
          <el-table-column type="index" label="#" width="50" />
          <el-table-column prop="username" label="用户名" min-width="120" show-overflow-tooltip />
          <el-table-column prop="phone" label="手机号" width="130" />
          <el-table-column prop="email" label="邮箱" min-width="160" show-overflow-tooltip />
          <el-table-column prop="status" label="状态" width="80" align="center">
            <template #default="{ row }">
              <el-tag :type="row.status === 0 ? 'success' : 'danger'" effect="light" round size="small">
                {{ row.status === 0 ? '正常' : '禁用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="surveyCount" label="问卷数" width="70" align="center" />
          <el-table-column prop="createAt" label="注册时间" width="170" />
          <el-table-column label="操作" width="160" fixed="right">
            <template #default="{ row }">
              <el-button
                size="small"
                text
                :type="row.status === 0 ? 'warning' : 'success'"
                @click="toggleStatus(row)"
              >
                {{ row.status === 0 ? '禁用' : '启用' }}
              </el-button>
              <el-button size="small" text type="danger" @click="deleteUser(row)">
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
            @current-change="loadUsers"
          />
        </div>
        <el-empty v-if="!loading && regularUsers.length === 0" description="暂无用户" :image-size="60" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.user-management {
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
  margin-bottom: 12px;
}

.section-header h3 {
  margin: 0 0 4px;
  color: #334155;
  font-size: 16px;
  font-weight: 600;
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
