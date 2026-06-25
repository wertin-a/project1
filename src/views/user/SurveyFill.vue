<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { api } from '@/api'
import { ElMessage } from 'element-plus'
import QuestionDisplay from '@/components/QuestionDisplay.vue'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()
const surveyId = Number(route.params.id) // 从路由参数获取问卷 ID

const survey = ref<any>(null)              // 当前填写的问卷数据
const answers = reactive<Record<string, string | string[]>>({}) // 用户作答记录
const respondentName = ref('')            // 填写人姓名（非匿名时）
const loading = ref(true)                 // 页面加载状态
const submitting = ref(false)             // 提交中状态
const startTime = ref(Date.now())         // 开始填写时间戳，用于计算用时

/** 已答题数 */
const answeredCount = computed(() => Object.keys(answers).length)
/** 总题数 */
const totalQuestions = computed(() => survey.value?.questions?.length || 0)
/** 完成进度百分比 */
const progress = computed(() =>
  totalQuestions.value > 0 ? Math.round((answeredCount.value / totalQuestions.value) * 100) : 0
)
/** 是否允许匿名 */
const anonymous = computed(() => survey.value?.isAnonymous === 1 || survey.value?.isAnonymous === '1')

/** 初始化：加载问卷数据，自动填充用户名 */
onMounted(async () => {
  try {
    const fillData = await api.getFillSurvey(surveyId)
    if (!fillData) { ElMessage.error('问卷不存在'); return }
    survey.value = fillData
    if (userStore.isLoggedIn) {
      respondentName.value = userStore.currentUser?.username || ''
    }
  } catch { ElMessage.error('加载失败') }
  finally { loading.value = false }
})

/** 更新某个题目的答案 */
function updateAnswer(questionId: string, value: string | string[]) {
  answers[questionId] = value
}

/** 提交问卷：校验必填 -> 提交 -> 跳转 */
async function handleSubmit() {
  if (!survey.value) return

  // 非匿名时必须填写姓名
  if (!anonymous.value && !respondentName.value.trim()) {
    ElMessage.warning('请填写您的姓名')
    return
  }

  // 检查必答题是否都已作答
  const missing = survey.value.questions.filter((q: any) => q.required === true || q.required === 'true')
    .filter((q: any) => !answers[q.id])
  if (missing.length > 0) {
    ElMessage.warning(`还有 ${missing.length} 道必答题未回答`)
    return
  }

  submitting.value = true
  try {
    const duration = Math.round((Date.now() - startTime.value) / 1000) // 计算答题用时（秒）
    const ans = survey.value.questions.map((q: any) => {
      const val = answers[q.id]
      return {
        questionId: q.id,
        value: Array.isArray(val) ? val.join(',') : (val || ''),
      }
    })
    await api.submitResponse(surveyId, ans, duration, respondentName.value.trim())
    ElMessage.success('提交成功，感谢您的参与！')
    router.push('/surveys/browse')
  } catch (e: any) { ElMessage.error(e.message || '提交失败') }
  finally { submitting.value = false }
}
</script>

<template>
  <div class="survey-fill" v-loading="loading">
    <div class="fill-container" v-if="survey">
      <!-- 头部：问卷标题、说明、元信息 -->
      <div class="fill-header">
        <div class="header-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="24" height="24">
            <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" />
            <rect x="9" y="3" width="6" height="4" rx="1" />
            <path d="M9 12l2 2 4-4" />
          </svg>
        </div>
        <h1>{{ survey.title }}</h1>
        <p class="fill-desc" v-if="survey.description">{{ survey.description }}</p>
        <div class="header-meta">
          <span>共 {{ totalQuestions }} 题</span>
          <span class="dot">·</span>
          <span v-if="anonymous">允许匿名</span>
          <span v-else>{{ userStore.currentUser?.username || '需填写姓名' }}</span>
        </div>
      </div>

      <!-- 非匿名时显示姓名输入框 -->
      <div class="name-section" v-if="!anonymous">
        <div class="name-label">您的姓名 <span class="required-star">*</span></div>
        <el-input
          v-model="respondentName"
          placeholder="请输入您的姓名"
          size="large"
          :disabled="submitting"
        />
      </div>

      <!-- 进度条 -->
      <div class="progress-bar-wrap">
        <div class="progress-info">
          <span>完成进度</span>
          <span>{{ progress }}%</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" :style="{ width: progress + '%' }"></div>
        </div>
      </div>

      <!-- 题目区域 -->
      <div class="fill-body">
        <QuestionDisplay
          :questions="survey.questions || []"
          :answers="answers"
          @update:answer="updateAnswer"
        />
      </div>

      <!-- 操作按钮 -->
      <div class="fill-actions">
        <el-button size="large" plain @click="router.back()">返回</el-button>
        <el-button type="primary" size="large" :loading="submitting" @click="handleSubmit">
          ✦ 提交问卷 ✦
        </el-button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.survey-fill {
  max-width: 720px;
  margin: 0 auto;
  padding: 12px 0;
}

.fill-container {
  background: #fff;
  border: 1px solid #f3e8ff;
  border-radius: 20px;
  padding: 36px 40px;
  animation: cardPop 0.5s ease-out;
}

@keyframes cardPop {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}

.fill-header {
  text-align: center;
  margin-bottom: 24px;
}

.header-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  background: linear-gradient(135deg, #fce7f3, #fbcfe8);
  border-radius: 14px;
  color: #db2777;
  margin-bottom: 16px;
}

.fill-header h1 {
  margin: 0 0 8px;
  color: #334155;
  font-size: 22px;
  font-weight: 700;
}

.fill-desc {
  color: #64748b;
  margin: 0 0 10px;
  font-size: 14px;
  line-height: 1.6;
}

.header-meta {
  color: #a78bfa;
  font-size: 13px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.dot {
  color: #e9d5ff;
}

.name-section {
  margin-bottom: 20px;
  padding: 16px 20px;
  background: #faf5ff;
  border-radius: 12px;
  border: 1px solid #f3e8ff;
}

.name-label {
  font-size: 14px;
  font-weight: 600;
  color: #334155;
  margin-bottom: 8px;
}

.required-star {
  color: #dc2626;
}

/* 进度条 */
.progress-bar-wrap {
  margin-bottom: 28px;
}

.progress-info {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  color: #7c3aed;
  margin-bottom: 6px;
}

.progress-track {
  height: 8px;
  background: #f3e8ff;
  border-radius: 4px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #a78bfa, #c084fc, #f9a8d4);
  border-radius: 4px;
  transition: width 0.4s ease;
}

.fill-body {
  margin-bottom: 8px;
}

.fill-actions {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-top: 32px;
  padding-top: 24px;
  border-top: 1px solid #f3e8ff;
}
</style>
