/**
 * stores/user.ts - 用户状态管理（Pinia Store）
 * 管理当前登录用户的认证状态和信息，提供登录、注册、登出等操作方法
 */

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { User } from '@/types'
import { api } from '@/api'

/**
 * useUserStore - 用户 Store
 * 采用 Composition API（setup）模式定义
 */
export const useUserStore = defineStore('user', () => {
  // ==================== 状态 ====================

  /**
   * 当前登录用户信息
   * 初始化时尝试从 localStorage 恢复登录状态
   */
  const currentUser = ref<User | null>(api.getCurrentUser())

  // ==================== 计算属性 ====================

  /** 是否已登录（currentUser 不为 null） */
  const isLoggedIn = computed(() => currentUser.value !== null)

  /** 是否为管理员（角色为 admin） */
  const isAdmin = computed(() => currentUser.value?.role === 'admin')

  // ==================== 操作方法 ====================

  /**
   * 登录
   * 调用 API 登录后更新本地用户状态
   * @param username 用户名
   * @param password 密码
   */
  async function login(username: string, password: string) {
    const result = await api.login(username, password)
    currentUser.value = result.user
  }

  /**
   * 注册
   * 委托给 API 层，注册成功后不自动登录
   * @param data 注册信息
   */
  async function register(data: { username: string; password: string; phone: string; code: string; email?: string }) {
    await api.register(data)
  }

  /**
   * 登出
   * 调用 API 登出后清空本地用户状态
   */
  function logout() {
    api.logout()
    currentUser.value = null
  }

  /**
   * 更新当前用户信息（本地 + localStorage）
   * 用于个人资料修改成功后同步状态
   * @param data 要更新的字段
   */
  function updateUser(data: Partial<User>) {
    if (currentUser.value) {
      currentUser.value = { ...currentUser.value, ...data }
      localStorage.setItem('__currentUser', JSON.stringify(currentUser.value))
    }
  }

  return { currentUser, isLoggedIn, isAdmin, login, register, logout, updateUser }
})
