<!--
  AdminLayout.vue - 管理端布局
  与 MainLayout 结构相同但菜单项不同，面向管理员角色
  包含问卷管理、用户管理、模板管理等功能入口
-->
<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { Document, User, Collection, TurnOff } from '@element-plus/icons-vue'

const router = useRouter()
const userStore = useUserStore()

/** 退出登录 */
function handleLogout() {
  userStore.logout()
  router.push('/login')
}
</script>

<template>
  <el-container style="min-height: 100vh">
    <!-- 侧边栏 -->
    <el-aside width="220px" class="admin-sidebar">
      <div class="sidebar-header" @click="router.push('/admin/surveys')">
        <div class="sidebar-logo">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="22" height="22">
            <path d="M12 15a3 3 0 100-6 3 3 0 000 6z" />
            <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z" />
          </svg>
        </div>
        <span class="sidebar-title">管理后台</span>
      </div>

      <!-- 管理端导航菜单 -->
      <el-menu :default-active="router.currentRoute.value.path" router
        background-color="transparent" text-color="rgba(255,255,255,0.65)" active-text-color="#fff">
        <el-menu-item index="/admin/surveys">
          <el-icon><Document /></el-icon><span>问卷管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/users">
          <el-icon><User /></el-icon><span>用户管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/templates">
          <el-icon><Collection /></el-icon><span>模板管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/profile">
          <el-icon><User /></el-icon><span>个人中心</span>
        </el-menu-item>
      </el-menu>

      <div class="sidebar-footer">
        <div class="user-info" style="cursor:pointer" @click="router.push('/admin/profile')">
          <el-avatar :size="32" class="user-avatar" :src="userStore.currentUser?.image">
            {{ userStore.currentUser?.username?.[0] || 'A' }}
          </el-avatar>
          <span class="username">{{ userStore.currentUser?.username }}</span>
        </div>
        <div class="footer-actions">
          <el-button text size="small" class="footer-btn" @click="handleLogout">
            <el-icon><TurnOff /></el-icon> 退出
          </el-button>
        </div>
      </div>
    </el-aside>

    <el-container>
      <el-header class="admin-header">
        <div class="header-left">
          <!-- 管理员标识标签 -->
          <el-tag size="small" effect="dark" style="border-radius: 6px; background: linear-gradient(135deg, #f9a8d4, #c084fc); border: none; color: #fff;">管理端</el-tag>
          <span class="page-title">{{ router.currentRoute.value.meta?.title || '管理后台' }}</span>
        </div>
        <div class="header-right">
          <span class="header-star">✧</span>
          <span class="header-date">{{ new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' }) }}</span>
        </div>
      </el-header>
      <el-main class="admin-content">
        <router-view v-slot="{ Component }">
          <Transition name="slide-up" mode="out-in">
            <component :is="Component" />
          </Transition>
        </router-view>
      </el-main>
    </el-container>
  </el-container>
</template>

<style scoped>
.admin-sidebar { background: linear-gradient(180deg, #2e1065 0%, #4c1d95 50%, #5b21b6 100%); display: flex; flex-direction: column; overflow: hidden; position: relative; }
.admin-sidebar::before { content: ''; position: absolute; top: -50%; right: -50%; width: 200%; height: 200%; background: radial-gradient(circle at 100% 0%, rgba(249, 168, 212, 0.1) 0%, transparent 60%); pointer-events: none; }
.sidebar-header { height: 64px; display: flex; align-items: center; gap: 10px; padding: 0 20px; cursor: pointer; border-bottom: 1px solid rgba(255, 255, 255, 0.06); position: relative; z-index: 1; }
.sidebar-logo { display: flex; align-items: center; justify-content: center; width: 36px; height: 36px; background: linear-gradient(135deg, #c084fc, #a78bfa); border-radius: 10px; color: #fff; flex-shrink: 0; box-shadow: 0 2px 8px rgba(167, 139, 250, 0.3); }
.sidebar-title { color: #fff; font-size: 17px; font-weight: 700; letter-spacing: 0.5px; }
.el-menu { border-right: none; flex: 1; padding: 8px 0; position: relative; z-index: 1; }
.el-menu .el-menu-item { margin: 2px 8px; border-radius: 10px; height: 42px; line-height: 42px; }
.el-menu .el-menu-item.is-active { background: linear-gradient(135deg, rgba(167, 139, 250, 0.3), rgba(249, 168, 212, 0.2)) !important; border: none; }
.sidebar-footer { border-top: 1px solid rgba(255, 255, 255, 0.06); padding: 12px 16px; display: flex; flex-direction: column; gap: 8px; position: relative; z-index: 1; }
.user-info { display: flex; align-items: center; gap: 10px; }
.user-avatar { background: linear-gradient(135deg, #c084fc, #a78bfa) !important; flex-shrink: 0; }
.username { color: rgba(255, 255, 255, 0.85); font-size: 13px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.footer-actions { display: flex; align-items: center; gap: 8px; }
.footer-btn { color: rgba(255, 255, 255, 0.5) !important; font-size: 12px !important; padding: 4px 8px !important; border-radius: 8px !important; transition: all 0.2s ease !important; }
.footer-btn:hover { color: rgba(255, 255, 255, 0.85) !important; background: rgba(255, 255, 255, 0.08) !important; }
.admin-header { background: #fff; border-bottom: 1px solid #f3e8ff; display: flex; align-items: center; justify-content: space-between; padding: 0 28px; height: 64px; }
.header-left { display: flex; align-items: center; gap: 12px; }
.page-title { font-size: 17px; font-weight: 600; color: #334155; }
.header-right { display: flex; align-items: center; gap: 10px; }
.header-star { color: #c084fc; font-size: 14px; animation: twinkle 2s ease-in-out infinite; }
.header-date { font-size: 13px; color: #a78bfa; }
.admin-content { background: #faf5ff; min-height: calc(100vh - 64px); padding: 24px 28px; }
</style>
