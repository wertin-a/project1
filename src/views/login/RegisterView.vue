<!--
  RegisterView.vue - 用户注册页面
  提供手机号注册表单，支持发送短信验证码
-->
<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { api } from '@/api'
import { ElMessage } from 'element-plus'

const router = useRouter()
const userStore = useUserStore()

/** 注册表单数据 */
const form = reactive({
  username: '',
  password: '',
  phone: '',
  email: '',
  code: '',       // 短信验证码
})
const loading = ref(false)
const sendingCode = ref(false)
const countdown = ref(0)      // 验证码倒计时
let timer: ReturnType<typeof setInterval> | null = null

/** 发送验证码 */
async function handleSendCode() {
  if (!/^1\d{10}$/.test(form.phone)) {
    ElMessage.warning('请先输入正确的手机号')
    return
  }
  sendingCode.value = true
  try {
    await api.sendVerificationCode(form.phone)
    ElMessage.success('验证码已发送')
    // 启动 60 秒倒计时
    countdown.value = 60
    timer = setInterval(() => {
      countdown.value--
      if (countdown.value <= 0) {
        if (timer) clearInterval(timer)
        timer = null
      }
    }, 1000)
  } catch (e: any) {
    ElMessage.error(e.message || '发送失败')
  } finally {
    sendingCode.value = false
  }
}

/** 处理注册 */
async function handleRegister() {
  // 表单校验
  if (!form.username || !form.password || !form.phone || !form.code) {
    ElMessage.warning('请填写所有必填字段')
    return
  }
  if (!/^1\d{10}$/.test(form.phone)) {
    ElMessage.warning('请输入正确的手机号')
    return
  }
  loading.value = true
  try {
    await userStore.register({
      username: form.username,
      password: form.password,
      phone: form.phone,
      email: form.email,
      code: form.code,
    })
    ElMessage.success('注册成功，请登录')
    router.push('/login')
  } catch (e: any) {
    ElMessage.error(e.message || '注册失败')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="register-page">
    <div class="bg-decoration">
      <div class="blob blob-1"></div>
      <div class="blob blob-2"></div>
      <div class="blob blob-3"></div>
      <div class="blob blob-4"></div>
      <div class="floating-star s1">✦</div>
      <div class="floating-star s2">✧</div>
      <div class="floating-star s3">✦</div>
    </div>
    <div class="register-card">
      <div class="card-cute-deco"></div>
      <div class="register-header">
        <div class="logo-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="24" height="24">
            <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
            <circle cx="8.5" cy="7" r="4" />
            <line x1="20" y1="8" x2="20" y2="14" />
            <line x1="23" y1="11" x2="17" y2="11" />
          </svg>
        </div>
        <h2>创建账户 ✨</h2>
        <p>注册问卷平台账号，开始收集反馈吧</p>
      </div>

      <el-form @submit.prevent="handleRegister" label-position="top" class="register-form">
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="用户名" required>
              <el-input v-model="form.username" placeholder="请输入用户名" size="large" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="手机号" required>
              <el-input v-model="form.phone" placeholder="请输入手机号" size="large" maxlength="11" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="邮箱">
          <el-input v-model="form.email" placeholder="请输入邮箱（选填）" size="large" />
        </el-form-item>

        <!-- 验证码输入 + 发送按钮 -->
        <el-form-item label="验证码" required>
          <div style="display:flex; gap:12px; width:100%">
            <el-input v-model="form.code" placeholder="请输入6位验证码" size="large" maxlength="6" style="flex:1" />
            <el-button :disabled="countdown > 0" :loading="sendingCode" size="large" class="code-btn" @click="handleSendCode">
              {{ countdown > 0 ? `${countdown}s` : '获取验证码' }}
            </el-button>
          </div>
        </el-form-item>

        <el-row :gutter="16">
          <el-col :span="24">
            <el-form-item label="密码" required>
              <el-input v-model="form.password" type="password" placeholder="请输入密码" size="large" show-password />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item>
          <el-button type="primary" size="large" class="submit-btn" :loading="loading" @click="handleRegister">✦ 注 册 ✦</el-button>
        </el-form-item>
      </el-form>

      <div class="register-footer">
        已有账号？<router-link to="/login">立即登录 ♡</router-link>
      </div>
    </div>
  </div>
</template>

<style scoped>
.register-page { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #fdf2f8 0%, #ede9fe 30%, #fce7f3 60%, #fef3c7 100%); position: relative; overflow: hidden; }
.bg-decoration { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
.blob { position: absolute; border-radius: 50%; filter: blur(80px); opacity: 0.25; }
.blob-1 { width: 400px; height: 400px; background: #fbcfe8; top: -100px; right: -80px; animation: float 8s ease-in-out infinite; }
.blob-2 { width: 300px; height: 300px; background: #ddd6fe; bottom: -80px; left: -60px; animation: float 10s ease-in-out infinite reverse; }
.blob-3 { width: 200px; height: 200px; background: #fde68a; top: 30%; right: 15%; animation: float 12s ease-in-out infinite 2s; }
.blob-4 { width: 220px; height: 220px; background: #fecaca; bottom: 20%; right: 25%; animation: float 9s ease-in-out infinite 1s; }
.floating-star { position: absolute; font-size: 18px; opacity: 0.5; animation: float 6s ease-in-out infinite; }
.s1 { top: 15%; left: 8%; animation-delay: 0s; font-size: 20px; color: #f9a8d4; }
.s2 { top: 30%; right: 12%; animation-delay: 1.5s; font-size: 16px; color: #fcd34d; }
.s3 { bottom: 25%; left: 15%; animation-delay: 0.8s; font-size: 18px; color: #a78bfa; }
@keyframes float { 0%, 100% { transform: translate(0, 0) scale(1); } 33% { transform: translate(20px, -20px) scale(1.05); } 66% { transform: translate(-15px, 15px) scale(0.95); } }
.register-card { background: rgba(255, 255, 255, 0.88); backdrop-filter: blur(20px); border-radius: 24px; padding: 40px 36px; width: 540px; box-shadow: 0 8px 32px rgba(167, 139, 250, 0.12), 0 2px 8px rgba(0, 0, 0, 0.04); border: 1px solid rgba(255, 255, 255, 0.6); position: relative; z-index: 1; animation: cardEnter 0.6s ease-out; }
.card-cute-deco { position: absolute; top: -8px; left: 50%; transform: translateX(-50%); width: 80px; height: 4px; background: linear-gradient(90deg, #f9a8d4, #c084fc, #fcd34d); border-radius: 2px; }
@keyframes cardEnter { from { opacity: 0; transform: translateY(24px) scale(0.96); } to { opacity: 1; transform: translateY(0) scale(1); } }
.register-header { text-align: center; margin-bottom: 24px; }
.logo-icon { display: inline-flex; align-items: center; justify-content: center; width: 52px; height: 52px; background: linear-gradient(135deg, #c084fc, #a78bfa); border-radius: 16px; color: #fff; margin-bottom: 14px; box-shadow: 0 4px 12px rgba(167, 139, 250, 0.3); }
.register-header h2 { margin: 0 0 4px; color: #334155; font-size: 22px; font-weight: 700; }
.register-header p { margin: 0; color: #a78bfa; font-size: 13px; }
.register-form { margin-bottom: 4px; }
.submit-btn { width: 100%; height: 46px !important; font-size: 15px; font-weight: 600; letter-spacing: 2px; border-radius: 14px !important; }
.code-btn { min-width: 130px; border-radius: 10px !important; }
.register-footer { text-align: center; margin-top: 16px; color: #94a3b8; font-size: 14px; }
.register-footer a { font-weight: 500; }
</style>
