<!--
  MainLayout.vue - 用户端主布局
  提供侧边栏导航 + 顶部标题栏 + 主内容区的标准布局结构
  包含用户菜单导航、个人信息展示和退出登录功能
-->
<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { DataAnalysis, Document, Edit, DataLine, User, TurnOff } from '@element-plus/icons-vue'

const router = useRouter()
const userStore = useUserStore()

/** 退出登录：清除状态并跳转登录页 */
function handleLogout() {
  userStore.logout()
  router.push('/login')
}
</script>

<template>
  <el-container style="min-height: 100vh">
    <!-- 侧边栏 -->
    <el-aside width="220px" class="main-sidebar">
      <!-- 顶部 Logo 区域 -->
      <div class="sidebar-header" @click="router.push('/')">
        <div class="sidebar-logo">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="22" height="22">
            <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" />
            <rect x="9" y="3" width="6" height="4" rx="1" />
            <path d="M9 12l2 2 4-4" />
          </svg>
        </div>
        <span class="sidebar-title">问卷平台</span>
      </div>

      <!-- 导航菜单 -->
      <el-menu :default-active="router.currentRoute.value.path" router
        background-color="transparent" text-color="rgba(255,255,255,0.65)" active-text-color="#fff">
        <el-menu-item index="/dashboard">
          <el-icon><DataAnalysis /></el-icon><span>我的面板</span>
        </el-menu-item>
        <el-menu-item index="/surveys">
          <el-icon><Document /></el-icon><span>我的问卷</span>
        </el-menu-item>
        <el-menu-item index="/surveys/create">
          <el-icon><Edit /></el-icon><span>创建问卷</span>
        </el-menu-item>
        <el-menu-item index="/surveys/browse">
          <el-icon><DataLine /></el-icon><span>填写问卷</span>
        </el-menu-item>
        <el-menu-item index="/profile">
          <el-icon><User /></el-icon><span>个人中心</span>
        </el-menu-item>
      </el-menu>

      <!-- 底部用户信息和退出按钮 -->
      <div class="sidebar-footer">
        <div class="user-info" style="cursor:pointer" @click="router.push('/profile')">
          <el-avatar :size="32" class="user-avatar" :src="userStore.currentUser?.image">
            {{ userStore.currentUser?.username?.[0] || 'U' }}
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

    <!-- 右侧主区域 -->
    <el-container>
      <!-- 顶部标题栏 -->
      <el-header class="main-header">
        <div class="header-left">
          <span class="page-title">{{ router.currentRoute.value.meta?.title || '在线问卷调查平台' }}</span>
        </div>
        <div class="header-right">
          <span class="header-star">✧</span>
          <span class="header-date">{{ new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' }) }}</span>
        </div>
      </el-header>
      <!-- 主内容区，带路由过渡动画 -->
      <el-main class="main-content">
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
.main-sidebar { background: linear-gradient(180deg, #2e1065 0%, #4c1d95 50%, #5b21b6 100%); display: flex; flex-direction: column; overflow: hidden; position: relative; }
.main-sidebar::before { content: ''; position: absolute; top: -50%; right: -50%; width: 200%; height: 200%; background: radial-gradient(circle at 100% 0%, rgba(192, 132, 252, 0.1) 0%, transparent 60%); pointer-events: none; }
.sidebar-header { height: 64px; display: flex; align-items: center; gap: 10px; padding: 0 20px; cursor: pointer; border-bottom: 1px solid rgba(255, 255, 255, 0.06); position: relative; z-index: 1; }
.sidebar-logo { display: flex; align-items: center; justify-content: center; width: 36px; height: 36px; background: linear-gradient(135deg, #c084fc, #a78bfa); border-radius: 10px; color: #fff; flex-shrink: 0; box-shadow: 0 2px 8px rgba(167, 139, 250, 0.3); }
.sidebar-title { color: #fff; font-size: 17px; font-weight: 700; letter-spacing: 0.5px; }
.el-menu { border-right: none; flex: 1; padding: 8px 0; position: relative; z-index: 1; }
.el-menu .el-menu-item { margin: 2px 8px; border-radius: 10px; height: 42px; line-height: 42px; }
.el-menu .el-menu-item.is-active { background: linear-gradient(135deg, rgba(167, 139, 250, 0.3), rgba(192, 132, 252, 0.2)) !important; border: none; }
.sidebar-footer { border-top: 1px solid rgba(255, 255, 255, 0.06); padding: 12px 16px; display: flex; flex-direction: column; gap: 8px; position: relative; z-index: 1; }
.user-info { display: flex; align-items: center; gap: 10px; }
.user-avatar { background: linear-gradient(135deg, #c084fc, #a78bfa) !important; flex-shrink: 0; }
.username { color: rgba(255, 255, 255, 0.85); font-size: 13px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.footer-actions { display: flex; align-items: center; gap: 8px; }
.footer-btn { color: rgba(255, 255, 255, 0.5) !important; font-size: 12px !important; padding: 4px 8px !important; border-radius: 8px !important; transition: all 0.2s ease !important; }
.footer-btn:hover { color: rgba(255, 255, 255, 0.85) !important; background: rgba(255, 255, 255, 0.08) !important; }
.main-header { background: #fff; border-bottom: 1px solid #f3e8ff; display: flex; align-items: center; justify-content: space-between; padding: 0 28px; height: 64px; }
.header-left { display: flex; align-items: center; gap: 12px; }
.page-title { font-size: 17px; font-weight: 600; color: #334155; }
.header-right { display: flex; align-items: center; gap: 10px; }
.header-star { color: #c084fc; font-size: 14px; animation: twinkle 2s ease-in-out infinite; }
.header-date { font-size: 13px; color: #a78bfa; }
.main-content { background: #faf5ff; min-height: calc(100vh - 64px); padding: 24px 28px; }
</style>
