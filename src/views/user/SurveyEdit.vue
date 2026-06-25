<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { api } from '@/api'
import type { Question } from '@/types'
import { ElMessage } from 'element-plus'
import QuestionEditor from '@/components/QuestionEditor.vue'

const router = useRouter()
const route = useRoute()
const surveyId = Number(route.params.id) // 从路由参数获取问卷 ID

/** 编辑表单数据，结构与创建页一致 */
const form = reactive({
  title: '',
  description: '',
  type: 'public',
  isAnonymous: false,
  allowMultiSubmit: false,
  questions: [] as Question[],
})
const loading = ref(true)     // 问卷加载状态
const submitting = ref(false) // 提交保存状态

/** 初始化：加载问卷现有数据，填充表单 */
onMounted(async () => {
  try {
    const survey = await api.getSurveyById(surveyId)
    if (!survey) { ElMessage.error('问卷不存在'); router.push('/surveys'); return }
    if (survey.status !== 'draft') { ElMessage.warning('只能编辑草稿状态的问卷'); router.push('/surveys'); return }
    form.title = survey.title
    form.description = survey.description || ''
    form.type = survey.type?.toLowerCase() || 'public'
    form.isAnonymous = survey.isAnonymous === 1
    form.allowMultiSubmit = survey.allowMultiSubmit === 1
    form.questions = (survey.questionList || []).map((q: any) => ({
      id: q.id,
      type: q.type.toLowerCase(),
      title: q.title,
      required: q.required === true || q.required === 'true',
      options: (q.options || []).map((o: any) => ({ id: o.id, label: typeof o === 'string' ? o : o.label })),
    }))
  } catch { ElMessage.error('加载失败') }
  finally { loading.value = false }
})

/** 提交保存：更新问卷基本信息，删除旧题目再重新创建，可选发布 */
async function handleSubmit(status: string) {
  if (!form.title) { ElMessage.warning('请输入问卷标题'); return }
  if (form.questions.length === 0) { ElMessage.warning('请至少添加一个题目'); return }

  submitting.value = true
  try {
    await api.updateSurvey(surveyId, {
      title: form.title,
      description: form.description,
      isAnonymous: form.isAnonymous ? 1 : 0,
      allowMultiSubmit: form.allowMultiSubmit ? 1 : 0,
    })

    // 删除旧题目，重新创建新题目（简化实现）
    const survey = await api.getSurveyById(surveyId)
    for (const oldQ of (survey.questionList || [])) {
      if (oldQ.id) await api.deleteQuestion(surveyId, oldQ.id)
    }
    for (const q of form.questions) {
      await api.createQuestion(surveyId, {
        type: q.type.toUpperCase(),
        title: q.title,
        required: q.required || false,
        sortOrder: 0,
        options: (q.options || []).map((opt: any, idx: number) => ({
          label: typeof opt === 'string' ? opt : opt.label || opt,
          sortOrder: idx,
        })),
      })
    }

    if (status === 'published') {
      await api.publishSurvey(surveyId)
    }

    ElMessage.success('保存成功')
    router.push('/surveys')
  } catch (e: any) { ElMessage.error(e.message || '保存失败') }
  finally { submitting.value = false }
}
</script>

<template>
  <div class="survey-edit" v-loading="loading">
    <div class="page-header">
      <h2>编辑问卷 <span class="header-deco">✦</span></h2>
      <p>修改问卷信息和题目</p>
    </div>

    <!-- 第一步：基本信息 -->
    <div class="form-section">
      <div class="section-label">
        <span class="section-step">1</span>
        <div>
          <span class="section-title">基本信息</span>
          <span class="section-desc">修改问卷标题和说明</span>
        </div>
      </div>
      <div class="section-body">
        <el-form label-position="top">
          <el-form-item label="问卷标题" required>
            <el-input v-model="form.title" placeholder="请输入问卷标题" size="large" maxlength="100" show-word-limit />
          </el-form-item>
          <el-form-item label="问卷说明">
            <el-input v-model="form.description" type="textarea" :rows="3" placeholder="请输入问卷说明" maxlength="500" show-word-limit />
          </el-form-item>
          <el-form-item label="允许匿名填写">
            <el-radio-group v-model="form.isAnonymous">
              <el-radio :value="false" size="large">否</el-radio>
              <el-radio :value="true" size="large">是</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="允许重新填写">
            <el-radio-group v-model="form.allowMultiSubmit">
              <el-radio :value="false" size="large">否</el-radio>
              <el-radio :value="true" size="large">是</el-radio>
            </el-radio-group>
          </el-form-item>
        </el-form>
      </div>
    </div>

    <!-- 第二步：题目设计 -->
    <div class="form-section">
      <div class="section-label">
        <span class="section-step">2</span>
        <div>
          <span class="section-title">题目设计</span>
          <span class="section-desc">调整问卷题目</span>
        </div>
      </div>
      <div class="section-body">
        <QuestionEditor v-model="form.questions" />
      </div>
    </div>

    <div class="form-actions">
      <el-button size="large" @click="router.back()">取消</el-button>
      <el-button size="large" :loading="submitting" @click="handleSubmit('draft')">保存草稿</el-button>
      <el-button type="primary" size="large" :loading="submitting" @click="handleSubmit('published')">保存并发布</el-button>
    </div>
  </div>
</template>

<style scoped>
.survey-edit {
  max-width: 900px;
  margin: 0 auto;
  animation: cardPop 0.5s ease-out;
}

@keyframes cardPop {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}

.page-header {
  margin-bottom: 24px;
}

.page-header h2 {
  margin: 0 0 4px;
  color: #334155;
  font-size: 22px;
  font-weight: 700;
}

.header-deco {
  color: #c084fc;
  font-size: 16px;
}

.page-header p {
  margin: 0;
  color: #a78bfa;
  font-size: 14px;
}

.form-section {
  background: #fff;
  border: 1px solid #f3e8ff;
  border-radius: 16px;
  margin-bottom: 20px;
  overflow: hidden;
}

.section-label {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 20px 24px;
  background: #faf5ff;
  border-bottom: 1px solid #f3e8ff;
}

.section-step {
  width: 32px;
  height: 32px;
  background: linear-gradient(135deg, #a78bfa, #c084fc);
  color: #fff;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 700;
  flex-shrink: 0;
}

.section-title {
  display: block;
  font-weight: 600;
  font-size: 15px;
  color: #334155;
}

.section-desc {
  display: block;
  font-size: 13px;
  color: #a78bfa;
  margin-top: 1px;
}

.section-body {
  padding: 24px;
}

.form-actions {
  margin-top: 24px;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
</style>
