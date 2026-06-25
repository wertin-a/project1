<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/api'
import type { Question } from '@/types'
import { ElMessage } from 'element-plus'
import { CopyDocument } from '@element-plus/icons-vue'
import QuestionEditor from '@/components/QuestionEditor.vue'

const router = useRouter()

/** 创建表单数据 */
const form = reactive({
  title: '',
  description: '',
  type: 'public',               // 发布范围：public / assigned
  targetPhones: '',             // 指定用户手机号（逗号分隔）
  isAnonymous: false,           // 是否匿名
  allowMultiSubmit: false,      // 是否允许多次提交
  questions: [] as Question[],
})
const submitting = ref(false)

// 模板相关状态
const templateDialogVisible = ref(false)
const templates = ref<any[]>([])
const templateLoading = ref(false)
const templatePage = ref(1)
const templateTotal = ref(0)
const selectedTemplateId = ref<number | null>(null)
const applyTitle = ref('')
const applyDescription = ref('')

/** 打开使用模板弹窗，加载模板列表 */
async function openTemplateDialog() {
  applyTitle.value = ''
  applyDescription.value = ''
  selectedTemplateId.value = null
  templatePage.value = 1
  templateLoading.value = true
  templateDialogVisible.value = true
  try {
    const res = await api.getTemplates(1, 10)
    templates.value = res.list
    templateTotal.value = res.total
  } catch {
    templates.value = []
  } finally {
    templateLoading.value = false
  }
}

/** 分页加载模板数据 */
async function loadTemplates() {
  templateLoading.value = true
  try {
    const res = await api.getTemplates(templatePage.value, 10)
    templates.value = res.list
    templateTotal.value = res.total
  } catch {
    templates.value = []
  } finally {
    templateLoading.value = false
  }
}

/** 应用选中的模板：根据模板创建新问卷并跳转到编辑页 */
async function applySelectedTemplate() {
  if (!selectedTemplateId.value) { ElMessage.warning('请选择一个模板'); return }
  if (!applyTitle.value) { ElMessage.warning('请输入问卷标题'); return }
  try {
    const result = await api.applyTemplate(selectedTemplateId.value, applyTitle.value, applyDescription.value)
    ElMessage.success('模板应用成功')
    templateDialogVisible.value = false
    router.push(`/surveys/${result.id}/edit`)
  } catch (e: any) {
    ElMessage.error(e.message || '应用失败')
  }
}

/** 提交创建：先创建问卷，再逐题创建，可选发布 */
async function handleSubmit(status: string) {
  if (!form.title) { ElMessage.warning('请输入问卷标题'); return }
  if (form.questions.length === 0) { ElMessage.warning('请至少添加一个题目'); return }

  submitting.value = true
  try {
    const phones = form.type === 'assigned'
      ? form.targetPhones.split(/[,，\s]+/).filter(Boolean)
      : []

    const surveyData: any = {
      title: form.title,
      description: form.description,
      type: form.type.toUpperCase(),
      targetPhones: phones,
      isAnonymous: form.isAnonymous ? 1 : 0,
      allowMultiSubmit: form.allowMultiSubmit ? 1 : 0,
    }

    const surveyResult = await api.createSurvey(surveyData)
    const surveyId = surveyResult.id

    // 逐一创建题目
    for (const q of form.questions) {
      await api.createQuestion(surveyId, {
        type: q.type.toUpperCase(),
        title: q.title,
        required: q.required || false,
        sortOrder: 0,
        options: q.options?.map((opt, idx) => ({
          label: typeof opt === 'string' ? opt : opt.label,
          sortOrder: idx,
        })) || [],
      })
    }

    if (status === 'published') {
      await api.publishSurvey(surveyId)
    }

    ElMessage.success(status === 'published' ? '创建并发布成功' : '草稿保存成功')
    router.push('/surveys')
  } catch (e: any) {
    ElMessage.error(e.message || '创建失败')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="survey-create">
    <div class="page-header">
      <h2>创建问卷 <span class="header-deco">✦</span></h2>
      <p>填写基本信息并设计题目</p>
    </div>

    <!-- 第一步：基本信息 -->
    <div class="form-section">
      <div class="section-label">
        <span class="section-step">1</span>
        <div>
          <span class="section-title">基本信息</span>
          <span class="section-desc">设置问卷的标题和发布范围</span>
        </div>
      </div>
      <div class="section-body">
        <el-form label-position="top">
          <el-form-item label="问卷标题" required>
            <el-input v-model="form.title" placeholder="请输入问卷标题" size="large" maxlength="100" show-word-limit />
          </el-form-item>
          <el-form-item label="问卷说明">
            <el-input v-model="form.description" type="textarea" :rows="3" placeholder="请输入问卷说明（选填）" maxlength="500" show-word-limit />
          </el-form-item>
          <el-form-item label="发布范围">
            <el-radio-group v-model="form.type">
              <el-radio value="public" size="large">面向所有用户（公开）</el-radio>
              <el-radio value="assigned" size="large">指定用户</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item v-if="form.type === 'assigned'" label="指定用户手机号（多个用逗号分隔）">
            <el-input v-model="form.targetPhones" type="textarea" :rows="2" placeholder="13800138000, 13900139000" />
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
          <span class="section-desc">添加和管理问卷题目</span>
        </div>
      </div>
      <div class="section-body">
        <QuestionEditor v-model="form.questions" />
      </div>
    </div>

    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:24px">
      <el-button size="large" plain @click="openTemplateDialog">
        <el-icon><CopyDocument /></el-icon> 使用模板
      </el-button>
      <div style="display:flex;gap:12px">
        <el-button size="large" @click="router.back()">取消</el-button>
        <el-button size="large" :loading="submitting" @click="handleSubmit('draft')">保存草稿</el-button>
        <el-button type="primary" size="large" :loading="submitting" @click="handleSubmit('published')">保存并发布</el-button>
      </div>
    </div>

    <!-- 使用模板弹窗 -->
    <el-dialog v-model="templateDialogVisible" title="使用模板" width="600px" :close-on-click-modal="false">
      <div v-loading="templateLoading">
        <template v-if="templates.length === 0">
          <el-empty description="暂无可用模板" :image-size="60" />
        </template>
        <template v-else>
          <div style="margin-bottom:12px;font-size:13px;color:#a78bfa">选择一个模板来快速创建问卷</div>
          <el-table :data="templates" stripe size="small" :max-height="360" @row-click="(row: any) => { selectedTemplateId = row.id; applyTitle = row.title }" style="cursor:pointer">
            <el-table-column label="#" width="50">
              <template #default="{ row }">
                <el-radio :value="row.id" v-model="selectedTemplateId" size="small" />
              </template>
            </el-table-column>
            <el-table-column prop="title" label="模板名称" min-width="160" />
            <el-table-column prop="questionCount" label="题目数" width="70" align="center" />
            <el-table-column prop="useCount" label="使用次数" width="80" align="center" />
          </el-table>
          <div class="template-pagination">
            <span style="color:#a78bfa;font-size:13px">共 {{ templateTotal }} 条记录</span>
            <el-pagination
              v-if="templateTotal > 10"
              v-model:current-page="templatePage"
              :total="templateTotal"
              :page-size="10"
              layout="prev, pager, next"
              background
              small
              @current-change="loadTemplates"
            />
          </div>
          <div style="margin-top:16px;padding-top:16px;border-top:1px solid #f3e8ff">
            <el-form label-position="top">
              <el-form-item label="问卷标题" required>
                <el-input v-model="applyTitle" placeholder="请输入新问卷标题" />
              </el-form-item>
              <el-form-item label="问卷说明">
                <el-input v-model="applyDescription" type="textarea" :rows="2" placeholder="选填" />
              </el-form-item>
            </el-form>
          </div>
        </template>
      </div>
      <template #footer>
        <el-button @click="templateDialogVisible = false">取消</el-button>
        <el-button type="primary" :disabled="!selectedTemplateId || !applyTitle" @click="applySelectedTemplate">确定使用</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.survey-create {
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

.template-pagination {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 12px;
}
</style>
