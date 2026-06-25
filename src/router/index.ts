/**
 * router/index.ts - Vue Router 路由配置
 * 采用 Hash 历史模式，配置了登录页、用户端和管理端的所有路由
 * 包含路由守卫：认证检查和管理员权限检查
 */

import { createRouter, createWebHashHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { useUserStore } from '@/stores/user'

/**
 * 路由表定义
 * noAuth: 不需要登录即可访问
 * requiresAuth: 需要登录才能访问
 * requiresAdmin: 需要管理员权限才能访问
 */
const routes: RouteRecordRaw[] = [
  // ==================== 公开路由 ====================
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/login/LoginView.vue'),
    meta: { title: '登录', noAuth: true },
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('@/views/login/RegisterView.vue'),
    meta: { title: '注册', noAuth: true },
  },
  {
    path: '/fill/:id',
    name: 'SurveyFill',
    component: () => import('@/views/user/SurveyFill.vue'),
    meta: { title: '填写问卷', noAuth: true },
  },

  // ==================== 根路径重定向 ====================
  {
    path: '/',
    redirect: '/dashboard',
  },

  // ==================== 用户端路由（需登录） ====================
  {
    path: '/',
    component: () => import('@/layout/MainLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      { path: 'dashboard', name: 'Dashboard', component: () => import('@/views/user/UserDashboard.vue'), meta: { title: '我的面板' } },
      { path: 'surveys', name: 'SurveyList', component: () => import('@/views/user/SurveyList.vue'), meta: { title: '我的问卷' } },
      { path: 'surveys/create', name: 'SurveyCreate', component: () => import('@/views/user/SurveyCreate.vue'), meta: { title: '创建问卷' } },
      { path: 'surveys/browse', name: 'SurveyBrowse', component: () => import('@/views/user/SurveyBrowse.vue'), meta: { title: '填写问卷' } },
      { path: 'surveys/:id/edit', name: 'SurveyEdit', component: () => import('@/views/user/SurveyEdit.vue'), meta: { title: '编辑问卷' } },
      { path: 'surveys/:id/analysis', name: 'SurveyAnalysis', component: () => import('@/views/user/SurveyAnalysis.vue'), meta: { title: '问卷分析' } },
      { path: 'profile', name: 'Profile', component: () => import('@/views/user/ProfileView.vue'), meta: { title: '个人中心' } },
    ],
  },

  // ==================== 管理端路由（需登录 + 管理员） ====================
  {
    path: '/admin',
    component: () => import('@/layout/AdminLayout.vue'),
    meta: { requiresAuth: true, requiresAdmin: true },
    children: [
      { path: '', redirect: '/admin/surveys' },
      { path: 'surveys', name: 'AdminSurveyList', component: () => import('@/views/admin/SurveyManagement.vue'), meta: { title: '问卷管理' } },
      { path: 'surveys/:id/analysis', name: 'AdminSurveyAnalysis', component: () => import('@/views/user/SurveyAnalysis.vue'), meta: { title: '问卷分析' } },
      { path: 'users', name: 'AdminUsers', component: () => import('@/views/admin/UserManagement.vue'), meta: { title: '用户管理' } },
      { path: 'templates', name: 'AdminTemplates', component: () => import('@/views/admin/TemplateManagement.vue'), meta: { title: '模板管理' } },
      { path: 'profile', name: 'AdminProfile', component: () => import('@/views/user/ProfileView.vue'), meta: { title: '个人中心' } },
    ],
  },
]

// 创建路由实例（使用 Hash 模式）
const router = createRouter({
  history: createWebHashHistory(),
  routes,
})

/**
 * 路由前置守卫
 * 1. noAuth 标记的路由（登录、注册、填写）直接放行
 * 2. requiresAuth 标记的路由需要登录，未登录跳转到登录页
 * 3. requiresAdmin 标记的路由需要管理员权限，非管理员跳转到用户面板
 */
router.beforeEach((to, _from, next) => {
  const userStore = useUserStore()

  // 不需要认证的路由直接放行
  if (to.meta.noAuth) {
    next()
    return
  }

  // 需要认证但未登录 → 跳转登录页，携带重定向参数
  if (to.meta.requiresAuth && !userStore.isLoggedIn) {
    next({ path: '/login', query: { redirect: to.fullPath } })
    return
  }

  // 需要管理员权限但不是管理员 → 跳转用户面板
  if (to.meta.requiresAdmin && !userStore.isAdmin) {
    next({ path: '/dashboard' })
    return
  }

  // 通过所有检查
  next()
})

export default router
