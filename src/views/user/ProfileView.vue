<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useUserStore } from '@/stores/user'
import { useRouter } from 'vue-router'
import { api } from '@/api'
import { ElMessage } from 'element-plus'
import { User, Plus } from '@element-plus/icons-vue'

const userStore = useUserStore()
const router = useRouter()

/** 个人资料表单 */
const form = reactive({
  username: '',
  email: '',
  phone: '',
  image: '',
})
const loading = ref(true)   // 页面加载中
const uploading = ref(false) // 头像上传中
const fileInput = ref<HTMLInputElement>()

/** 点击头像触发文件选择 */
function handleAvatarClick() {
  fileInput.value?.click()
}

/** 选择文件后上传头像，并更新用户信息 */
async function handleFileChange(e: Event) {
  const target = e.target as HTMLInputElement
  const file = target.files?.[0]
  if (!file) return
  uploading.value = true
  try {
    const url = await api.upload(file)
    form.image = url
    await api.updateProfile({ username: form.username, email: form.email, image: url })
    userStore.updateUser({ image: url })
    ElMessage.success('头像更新成功')
  } catch {
    ElMessage.error('上传失败')
  } finally {
    uploading.value = false
    target.value = ''
  }
}

/** 初始化：加载用户资料 */
onMounted(async () => {
  try {
    const user = await api.getUserProfile()
    if (user) {
      form.username = user.username || ''
      form.email = user.email || ''
      form.phone = user.phone || ''
      form.image = user.image || ''
    }
  } catch { /* 使用本地缓存数据 */ }
  finally {
    const cached = userStore.currentUser
    if (!form.username && cached) {
      form.username = cached.username || ''
      form.email = cached.email || ''
    }
    loading.value = false
  }
})

/** 保存个人资料 */
async function handleSave() {
  if (!form.username) { ElMessage.warning('用户名不能为空'); return }
  loading.value = true
  try {
    await api.updateProfile({ username: form.username, email: form.email, image: form.image || undefined })
    userStore.updateUser({ username: form.username, email: form.email, image: form.image || undefined })
    ElMessage.success('保存成功')
  } catch {
    ElMessage.error('保存失败')
  } finally {
    loading.value = false
  }
}

// ===== 修改密码 =====
const dialogVisible = ref(false)
const passwordForm = reactive({
  oldPassword: '',
  newPassword: '',
})
const changingPassword = ref(false)

function openChangePassword() {
  passwordForm.oldPassword = ''
  passwordForm.newPassword = ''
  dialogVisible.value = true
}

/** 确认修改密码：成功后将强制重新登录 */
async function handleConfirmChangePassword() {
  if (!passwordForm.oldPassword) { ElMessage.warning('请输入原密码'); return }
  if (!passwordForm.newPassword) { ElMessage.warning('请输入新密码'); return }
  if (passwordForm.newPassword.length < 6) { ElMessage.warning('密码至少6位'); return }

  changingPassword.value = true
  try {
    await api.updatePassword(passwordForm.oldPassword, passwordForm.newPassword)
    dialogVisible.value = false
    ElMessage.success('密码修改成功，请重新登录')
    userStore.logout()
    router.push('/login')
  } catch (e: any) {
    ElMessage.error(e.message || '密码修改失败')
  } finally {
    changingPassword.value = false
  }
}

function handleCloseDialog() {
  dialogVisible.value = false
}

// ===== 修改手机号 =====
const phoneDialogVisible = ref(false)
const phoneForm = reactive({
  oldPhone: '',
  newPhone: '',
  code: '',
})
const sendingCode = ref(false)
const changingPhone = ref(false)
const countdown = ref(0)
let phoneTimer: ReturnType<typeof setInterval> | null = null

function openPhoneDialog() {
  phoneForm.oldPhone = form.phone
  phoneForm.newPhone = ''
  phoneForm.code = ''
  phoneDialogVisible.value = true
}

/** 发送验证码到原手机号 */
async function handleSendPhoneCode() {
  if (!/^1\d{10}$/.test(phoneForm.oldPhone)) {
    ElMessage.warning('请输入正确的手机号')
    return
  }
  sendingCode.value = true
  try {
    await api.sendVerificationCode(phoneForm.oldPhone)
    ElMessage.success('验证码已发送')
    countdown.value = 60
    phoneTimer = setInterval(() => {
      countdown.value--
      if (countdown.value <= 0) {
        if (phoneTimer) clearInterval(phoneTimer)
        phoneTimer = null
      }
    }, 1000)
  } catch (e: any) {
    ElMessage.error(e.message || '发送失败')
  } finally {
    sendingCode.value = false
  }
}

/** 确认修改手机号 */
async function handleUpdatePhone() {
  if (!phoneForm.newPhone) { ElMessage.warning('请输入新手机号'); return }
  if (!/^1\d{10}$/.test(phoneForm.newPhone)) { ElMessage.warning('请输入正确的手机号'); return }
  if (!phoneForm.code) { ElMessage.warning('请输入验证码'); return }
  changingPhone.value = true
  try {
    await api.updatePhone(phoneForm.oldPhone, phoneForm.newPhone, phoneForm.code)
    phoneDialogVisible.value = false
    form.phone = phoneForm.newPhone
    ElMessage.success('手机号修改成功')
  } catch (e: any) {
    ElMessage.error(e.message || '修改失败')
  } finally {
    changingPhone.value = false
  }
}

function handleClosePhoneDialog() {
  phoneDialogVisible.value = false
  if (phoneTimer) clearInterval(phoneTimer)
  phoneTimer = null
}
</script>

<template>
  <div class="profile-page" v-loading="loading">
    <div class="profile-header">
      <div class="header-cute-deco"></div>
      <!-- 头像区域 -->
      <div class="avatar-section">
        <div class="avatar-wrapper" @click="handleAvatarClick" :class="{ uploading }">
          <el-avatar :size="80" class="profile-avatar" :src="form.image || undefined">
            {{ !form.image ? (userStore.currentUser?.username?.[0] || 'U') : '' }}
          </el-avatar>
          <div class="avatar-overlay">
            <el-icon :size="18"><Plus /></el-icon>
            <span>{{ uploading ? '上传中' : '更换' }}</span>
          </div>
        </div>
        <input ref="fileInput" type="file" accept="image/*" style="display:none" @change="handleFileChange" />
        <div class="avatar-info">
          <span class="profile-name">{{ userStore.currentUser?.username }}</span>
          <el-tag :type="userStore.isAdmin ? 'danger' : 'primary'" size="small" round>
            {{ userStore.isAdmin ? '管理员' : '普通用户' }}
          </el-tag>
        </div>
      </div>
    </div>

    <!-- 个人信息表单 -->
    <div class="profile-body">
      <div class="section-card">
        <div class="section-label">
          <el-icon :size="18" color="#7c3aed"><User /></el-icon>
          <span>个人信息 ✨</span>
        </div>
        <div class="section-body">
          <el-form label-position="top" class="profile-form">
            <el-form-item label="用户名">
              <el-input v-model="form.username" placeholder="请输入用户名" />
            </el-form-item>
            <el-form-item label="邮箱">
              <el-input v-model="form.email" placeholder="请输入邮箱" />
            </el-form-item>
            <el-form-item label="手机号">
              <div style="display:flex; align-items:center; gap:12px; width:100%">
                <el-input v-model="form.phone" placeholder="暂无手机号" disabled style="flex:1" />
                <el-button size="default" @click="openPhoneDialog">修改手机号</el-button>
              </div>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" :loading="loading" @click="handleSave">保存修改</el-button>
              <el-button style="margin-left:12px" @click="openChangePassword">修改密码</el-button>
            </el-form-item>
          </el-form>
        </div>
      </div>
    </div>

    <!-- 修改密码弹窗 -->
    <el-dialog v-model="dialogVisible" title="修改密码" width="420px" :close-on-click-modal="false" @close="handleCloseDialog">
      <el-form label-position="top">
        <el-form-item label="原密码" required>
          <el-input v-model="passwordForm.oldPassword" type="password" placeholder="请输入原密码" show-password />
        </el-form-item>
        <el-form-item label="新密码" required>
          <el-input v-model="passwordForm.newPassword" type="password" placeholder="请输入新密码（至少6位）" show-password />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="handleCloseDialog">取消</el-button>
        <el-button type="primary" :loading="changingPassword" @click="handleConfirmChangePassword">确认修改</el-button>
      </template>
    </el-dialog>

    <!-- 修改手机号弹窗 -->
    <el-dialog v-model="phoneDialogVisible" title="修改手机号" width="420px" :close-on-click-modal="false" @close="handleClosePhoneDialog">
      <el-form label-position="top">
        <el-form-item label="原手机号">
          <el-input v-model="phoneForm.oldPhone" disabled />
        </el-form-item>
        <el-form-item label="新手机号" required>
          <el-input v-model="phoneForm.newPhone" placeholder="请输入新手机号" maxlength="11" />
        </el-form-item>
        <el-form-item label="验证码" required>
          <div style="display:flex; gap:12px; width:100%">
            <el-input v-model="phoneForm.code" placeholder="请输入6位验证码" maxlength="6" style="flex:1" />
            <el-button :disabled="countdown > 0" :loading="sendingCode" @click="handleSendPhoneCode">
              {{ countdown > 0 ? `${countdown}s` : '获取验证码' }}
            </el-button>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="handleClosePhoneDialog">取消</el-button>
        <el-button type="primary" :loading="changingPhone" @click="handleUpdatePhone">确认修改</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.profile-page {
  max-width: 700px;
  animation: cardPop 0.5s ease-out;
}

@keyframes cardPop {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}

.profile-header {
  background: linear-gradient(135deg, #7c3aed 0%, #a78bfa 40%, #c084fc 70%, #f9a8d4 100%);
  border-radius: 20px;
  padding: 32px;
  margin-bottom: 24px;
  color: #fff;
  position: relative;
  overflow: hidden;
}

.header-cute-deco {
  position: absolute;
  top: -20px;
  right: -20px;
  width: 120px;
  height: 120px;
  background: radial-gradient(circle, rgba(255,255,255,0.08) 0%, transparent 70%);
  border-radius: 50%;
}

.avatar-section {
  display: flex;
  align-items: center;
  gap: 20px;
}

.avatar-wrapper {
  position: relative;
  cursor: pointer;
  border-radius: 50%;
  overflow: hidden;
}

.avatar-wrapper.uploading {
  pointer-events: none;
  opacity: 0.7;
}

.avatar-wrapper:hover .avatar-overlay {
  opacity: 1;
}

.avatar-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 12px;
  gap: 2px;
  opacity: 0;
  transition: opacity 0.2s ease;
  border-radius: 50%;
}

.profile-avatar {
  background: rgba(255, 255, 255, 0.2) !important;
  font-size: 28px !important;
  font-weight: 600;
  border: 3px solid rgba(255, 255, 255, 0.3);
}

.avatar-info {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.profile-name {
  font-size: 20px;
  font-weight: 700;
}

.section-card {
  background: #fff;
  border: 1px solid #f3e8ff;
  border-radius: 16px;
  overflow: hidden;
}

.section-label {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 18px 24px;
  background: #faf5ff;
  border-bottom: 1px solid #f3e8ff;
  font-weight: 600;
  font-size: 15px;
  color: #334155;
}

.section-body {
  padding: 24px;
}

.profile-form {
  max-width: 460px;
}
</style>
