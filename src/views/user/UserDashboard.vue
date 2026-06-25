<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { api } from '@/api'
import { ElMessage } from 'element-plus'
import { Edit, Document, Plus, DataLine, Clock } from '@element-plus/icons-vue'

const router = useRouter()
const userStore = useUserStore()

const surveys = ref<any[]>([])  // 问卷列表（用于最近问卷展示）
const loading = ref(true)

const publishedCount = ref(0) // 已发布问卷数
const draftCount = ref(0)     // 草稿问卷数
const closedCount = ref(0)    // 已关闭问卷数

/** 初始化：加载问卷数据并统计各状态数量 */
onMounted(async () => {
  try {
    const result = await api.getSurveys({ page: 1, pageSize: 100 })
    surveys.value = result.list
    publishedCount.value = surveys.value.filter((s: any) => s.status === 'published').length
    draftCount.value = surveys.value.filter((s: any) => s.status === 'draft').length
    closedCount.value = surveys.value.filter((s: any) => s.status === 'closed').length
  } catch {
    ElMessage.error('加载数据失败')
  } finally {
    loading.value = false
  }
})

</script>

<template>
  <div class="dashboard">
    <!-- 欢迎区域 -->
    <div class="welcome-section">
      <div class="welcome-text">
        <div class="welcome-greeting">
          <span class="greeting-star">✧</span>
          <h2>欢迎回来，{{ userStore.currentUser?.username }}</h2>
        </div>
        <p>{{ new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }) }}</p>
      </div>
      <div class="welcome-decoration">
        <svg viewBox="0 0 200 120" fill="none" xmlns="http://www.w3.org/2000/svg" class="welcome-svg">
          <circle cx="160" cy="30" r="60" fill="rgba(255,255,255,0.08)" />
          <circle cx="180" cy="50" r="40" fill="rgba(255,255,255,0.06)" />
          <path d="M40 85 L60 65 L80 75 L110 45 L140 60 L160 40" stroke="rgba(255,255,255,0.2)" stroke-width="2" fill="none" />
          <circle cx="40" cy="85" r="4" fill="rgba(255,255,255,0.3)" />
          <circle cx="60" cy="65" r="4" fill="rgba(255,255,255,0.3)" />
          <circle cx="80" cy="75" r="4" fill="rgba(255,255,255,0.3)" />
          <circle cx="110" cy="45" r="4" fill="rgba(255,255,255,0.4)" />
          <circle cx="140" cy="60" r="4" fill="rgba(255,255,255,0.3)" />
          <circle cx="160" cy="40" r="4" fill="rgba(255,255,255,0.3)" />
        </svg>
      </div>
    </div>

    <!-- 快捷操作卡片：创建问卷 / 我的问卷 / 填写问卷 -->
    <div class="quick-actions">
      <div class="action-card" @click="router.push('/surveys/create')">
        <div class="action-icon" style="background: linear-gradient(135deg, #fce7f3, #fbcfe8); color: #db2777;">
          <el-icon :size="24"><Plus /></el-icon>
        </div>
        <div class="action-info">
          <span class="action-title">创建问卷</span>
          <span class="action-desc">快速创建新问卷</span>
        </div>
      </div>
      <div class="action-card" @click="router.push('/surveys')">
        <div class="action-icon" style="background: linear-gradient(135deg, #ede9fe, #ddd6fe); color: #7c3aed;">
          <el-icon :size="24"><Document /></el-icon>
        </div>
        <div class="action-info">
          <span class="action-title">我的问卷</span>
          <span class="action-desc">管理和查看问卷</span>
        </div>
      </div>
      <div class="action-card" @click="router.push('/surveys/browse')">
        <div class="action-icon" style="background: linear-gradient(135deg, #fef3c7, #fde68a); color: #d97706;">
          <el-icon :size="24"><DataLine /></el-icon>
        </div>
        <div class="action-info">
          <span class="action-title">填写问卷</span>
          <span class="action-desc">参与公开问卷</span>
        </div>
      </div>
    </div>

    <!-- 统计卡片：已发布 / 草稿 / 已关闭 -->
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon" style="background: linear-gradient(135deg, #ede9fe, #ddd6fe);">
          <el-icon :size="20" color="#7c3aed"><Document /></el-icon>
        </div>
        <div class="stat-body">
          <span class="stat-value" style="color:#7c3aed">{{ publishedCount }}</span>
          <span class="stat-label">已发布</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background: linear-gradient(135deg, #fef3c7, #fde68a);">
          <el-icon :size="20" color="#d97706"><Edit /></el-icon>
        </div>
        <div class="stat-body">
          <span class="stat-value" style="color:#d97706">{{ draftCount }}</span>
          <span class="stat-label">草稿</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background: linear-gradient(135deg, #fce7f3, #fbcfe8);">
          <el-icon :size="20" color="#db2777"><Clock /></el-icon>
        </div>
        <div class="stat-body">
          <span class="stat-value" style="color:#db2777">{{ closedCount }}</span>
          <span class="stat-label">已关闭</span>
        </div>
      </div>
    </div>

    <!-- 最近问卷列表（最多显示5条已发布的） -->
    <div class="section-card">
      <div class="section-header">
        <span class="section-title"><span class="section-deco">✦</span> 最近问卷</span>
        <el-button text type="primary" @click="router.push('/surveys')">查看全部</el-button>
      </div>
      <el-table :data="surveys.filter((s: any) => s.status === 'published').slice(0, 5)" v-loading="loading" stripe>
        <el-table-column prop="title" label="问卷名称" min-width="200" show-overflow-tooltip />
        <el-table-column prop="createAt" label="创建时间" width="170" />
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button size="small" type="primary" round @click="router.push(`/fill/${row.id}`)">填写</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-empty v-if="!loading && surveys.filter((s: any) => s.status === 'published').length === 0" description="暂无已发布的问卷" :image-size="80" />
    </div>
  </div>
</template>

<style scoped>
.dashboard {
  max-width: 1200px;
}

/* 欢迎区域 */
.welcome-section {
  background: linear-gradient(135deg, #7c3aed 0%, #a78bfa 40%, #c084fc 70%, #f9a8d4 100%);
  border-radius: 20px;
  padding: 32px 36px;
  color: #fff;
  margin-bottom: 24px;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  position: relative;
  overflow: hidden;
}

.welcome-section::before {
  content: '';
  position: absolute;
  top: -50%;
  left: -20%;
  width: 70%;
  height: 200%;
  background: radial-gradient(circle, rgba(255,255,255,0.08) 0%, transparent 70%);
  pointer-events: none;
}

.welcome-greeting {
  display: flex;
  align-items: center;
  gap: 8px;
}

.greeting-star {
  font-size: 18px;
  animation: twinkle 2s ease-in-out infinite;
}

@keyframes twinkle {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.5; transform: scale(0.8); }
}

.welcome-text h2 {
  margin: 0 0 6px;
  font-size: 22px;
  font-weight: 700;
}

.welcome-text p {
  margin: 0 0 0 26px;
  opacity: 0.8;
  font-size: 14px;
}

.welcome-decoration {
  flex-shrink: 0;
}

.welcome-svg {
  width: 180px;
  height: 90px;
}

/* 快捷操作 */
.quick-actions {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}

.action-card {
  background: #fff;
  border: 1px solid #f3e8ff;
  border-radius: 16px;
  padding: 20px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 16px;
  transition: all 0.2s ease;
}

.action-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 24px rgba(167, 139, 250, 0.12);
  border-color: #c084fc;
}

.action-icon {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.action-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.action-title {
  font-weight: 600;
  font-size: 15px;
  color: #334155;
}

.action-desc {
  font-size: 13px;
  color: #a78bfa;
}

/* 统计卡片 */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}

.stat-card {
  background: #fff;
  border: 1px solid #f3e8ff;
  border-radius: 16px;
  padding: 20px 24px;
  display: flex;
  align-items: center;
  gap: 16px;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.stat-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 24px rgba(167, 139, 250, 0.12);
}

.stat-icon {
  width: 44px;
  height: 44px;
  border-radius: 14px;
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
  font-size: 28px;
  font-weight: 700;
  line-height: 1.2;
}

.stat-label {
  color: #a78bfa;
  font-size: 13px;
  margin-top: 2px;
}

/* 最近问卷卡片 */
.section-card {
  background: #fff;
  border: 1px solid #f3e8ff;
  border-radius: 16px;
  padding: 20px 24px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.section-deco {
  color: #c084fc;
  font-size: 14px;
}

.section-title {
  font-weight: 600;
  font-size: 16px;
  color: #334155;
}
</style>
