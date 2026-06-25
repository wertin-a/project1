<!--
  LoginView.vue - 登录页面
  提供用户名/密码登录表单，登录成功后根据角色跳转到对应的首页
-->
<script setup lang="ts">
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { ElMessage } from 'element-plus'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

/** 登录表单数据 */
const form = ref({ username: '', password: '' })
/** 登录按钮加载状态 */
const loading = ref(false)

/** 处理登录 */
async function handleLogin() {
  // 表单校验
  if (!form.value.username || !form.value.password) {
    ElMessage.warning('请输入用户名和密码')
    return
  }
  loading.value = true
  try {
    await userStore.login(form.value.username, form.value.password)
    ElMessage.success('登录成功')
    // 跳转到重定向页或按角色跳转
    const redirect = (route.query.redirect as string) || (userStore.isAdmin ? '/admin' : '/dashboard')
    router.push(redirect)
  } catch (e: any) {
    ElMessage.error(e.message || '登录失败')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-page">
    <!-- 背景装饰 -->
    <div class="bg-decoration">
      <div class="blob blob-1"></div>
      <div class="blob blob-2"></div>
      <div class="blob blob-3"></div>
      <div class="blob blob-4"></div>
      <div class="floating-star s1">✦</div>
      <div class="floating-star s2">✧</div>
      <div class="floating-star s3">✦</div>
      <div class="floating-star s4">✧</div>
    </div>

    <!-- 登录卡片 -->
    <div class="login-card">
      <div class="card-cute-deco"></div>
      <div class="login-header">
        <div class="logo-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="24" height="24">
            <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" />
            <rect x="9" y="3" width="6" height="4" rx="1" />
            <path d="M9 12l2 2 4-4" />
          </svg>
        </div>
        <h2>✨ 问卷调查平台 ✨</h2>
        <p>欢迎回来，开始今天的问卷之旅吧</p>
      </div>

      <!-- 登录表单 -->
      <el-form @submit.prevent="handleLogin" label-position="top" class="login-form">
        <el-form-item label="用户名">
          <el-input v-model="form.username" placeholder="请输入用户名" size="large" />
        </el-form-item>
        <el-form-item label="密码">
          <el-input v-model="form.password" type="password" placeholder="请输入密码" size="large" show-password />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" size="large" class="submit-btn" :loading="loading" @click="handleLogin">
            ✦ 登 录 ✦
          </el-button>
        </el-form-item>
      </el-form>

      <!-- 注册链接 -->
      <div class="login-footer">
        还没有账号？<router-link to="/register">立即注册 ♡</router-link>
      </div>
    </div>
  </div>
</template>

<style scoped>
.login-page { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #fdf2f8 0%, #ede9fe 30%, #fce7f3 60%, #fef3c7 100%); position: relative; overflow: hidden; }
.bg-decoration { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
.blob { position: absolute; border-radius: 50%; filter: blur(80px); opacity: 0.25; }
.blob-1 { width: 400px; height: 400px; background: #fbcfe8; top: -100px; right: -80px; animation: float 8s ease-in-out infinite; }
.blob-2 { width: 300px; height: 300px; background: #ddd6fe; bottom: -80px; left: -60px; animation: float 10s ease-in-out infinite reverse; }
.blob-3 { width: 200px; height: 200px; background: #fde68a; top: 30%; left: 15%; animation: float 12s ease-in-out infinite 2s; }
.blob-4 { width: 250px; height: 250px; background: #fecaca; top: 10%; right: 30%; animation: float 9s ease-in-out infinite 1s; }
.floating-star { position: absolute; font-size: 18px; color: #c084fc; opacity: 0.5; animation: float 6s ease-in-out infinite; }
.s1 { top: 12%; left: 10%; animation-delay: 0s; font-size: 22px; color: #f9a8d4; }
.s2 { top: 25%; right: 15%; animation-delay: 1s; font-size: 16px; color: #fcd34d; }
.s3 { bottom: 20%; left: 20%; animation-delay: 2s; font-size: 20px; color: #a78bfa; }
.s4 { bottom: 35%; right: 10%; animation-delay: 0.5s; font-size: 14px; color: #6ee7b7; }
@keyframes float { 0%, 100% { transform: translate(0, 0) scale(1); } 33% { transform: translate(20px, -20px) scale(1.05); } 66% { transform: translate(-15px, 15px) scale(0.95); } }
.login-card { background: rgba(255, 255, 255, 0.88); backdrop-filter: blur(20px); border-radius: 24px; padding: 40px 36px; width: 400px; box-shadow: 0 8px 32px rgba(167, 139, 250, 0.12), 0 2px 8px rgba(0, 0, 0, 0.04); border: 1px solid rgba(255, 255, 255, 0.6); position: relative; z-index: 1; animation: cardEnter 0.6s ease-out; }
.card-cute-deco { position: absolute; top: -8px; left: 50%; transform: translateX(-50%); width: 60px; height: 4px; background: linear-gradient(90deg, #f9a8d4, #c084fc, #fcd34d); border-radius: 2px; }
@keyframes cardEnter { from { opacity: 0; transform: translateY(24px) scale(0.96); } to { opacity: 1; transform: translateY(0) scale(1); } }
.login-header { text-align: center; margin-bottom: 28px; }
.logo-icon { display: inline-flex; align-items: center; justify-content: center; width: 56px; height: 56px; background: linear-gradient(135deg, #c084fc, #a78bfa); border-radius: 16px; color: #fff; margin-bottom: 16px; box-shadow: 0 4px 12px rgba(167, 139, 250, 0.3); }
.login-header h2 { margin: 0 0 4px; color: #334155; font-size: 22px; font-weight: 700; }
.login-header p { margin: 0; color: #a78bfa; font-size: 13px; }
.login-form { margin-bottom: 8px; }
.submit-btn { width: 100%; height: 46px !important; font-size: 15px; font-weight: 600; letter-spacing: 2px; border-radius: 14px !important; }
.login-footer { text-align: center; margin-top: 20px; color: #94a3b8; font-size: 14px; }
.login-footer a { font-weight: 500; }
</style>
