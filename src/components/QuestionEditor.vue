<!--
  QuestionEditor.vue - 题目编辑器组件
  用于问卷创建/编辑页面，支持添加、删除、排序题目以及管理选项
  通过 v-model 与父组件双向绑定题目列表
-->
<script setup lang="ts">
import { computed } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus, Delete, ArrowUp, ArrowDown } from '@element-plus/icons-vue'
import type { Question, QuestionType } from '@/types'

// 接收父组件的 v-model 值（题目列表）
const props = defineProps<{
  modelValue: Question[]
}>()

const emit = defineEmits<{
  'update:modelValue': [value: Question[]]
}>()

/** 通过计算属性实现 v-model 双向绑定 */
const questions = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val),
})

/** 题型映射：用于标签颜色和中文显示 */
const typeColors: Record<string, string> = { radio: 'primary', checkbox: 'success', text: 'warning' }
const typeLabels: Record<string, string> = { radio: '单选', checkbox: '多选', text: '填空' }

/**
 * 添加新题目
 * 根据题型设置默认标题，单选/多选题自动生成两个选项
 * @param type 题目类型
 */
function addQuestion(type: QuestionType) {
  const labels: Record<string, string> = { radio: '单选题', checkbox: '多选题', text: '填空题' }
  questions.value = [...questions.value, {
    id: Date.now(),
    type,
    title: labels[type] || '',
    required: false,
    options: type !== 'text' ? [{ label: '选项1' }, { label: '选项2' }] : [],
  }]
}

/** 删除指定位置的题目 */
function removeQuestion(index: number) {
  questions.value = questions.value.filter((_, i) => i !== index)
}

/**
 * 移动题目顺序
 * @param index 当前索引
 * @param direction -1 上移 / 1 下移
 */
function moveQuestion(index: number, direction: -1 | 1) {
  const newIndex = index + direction
  if (newIndex < 0 || newIndex >= questions.value.length) return
  const arr = [...questions.value]
  ;[arr[index], arr[newIndex]] = [arr[newIndex], arr[index]]
  questions.value = arr
}

/** 为指定题目添加一个新选项 */
function addOption(q: Question) {
  if (!q.options) q.options = []
  q.options.push({ label: `选项${q.options.length + 1}` })
}

/** 删除指定选项（至少保留两个） */
function removeOption(q: Question, optIndex: number) {
  if (!q.options || q.options.length <= 2) {
    ElMessage.warning('至少保留两个选项')
    return
  }
  q.options.splice(optIndex, 1)
}
</script>

<template>
  <div class="question-editor">
    <!-- 工具栏：显示题目总数，提供添加各类题型的按钮 -->
    <div class="toolbar">
      <span class="toolbar-title">题目列表（{{ questions.length }}题）</span>
      <div class="toolbar-actions">
        <el-button size="small" type="primary" plain @click="addQuestion('radio')">
          <el-icon><Plus /></el-icon> 单选题
        </el-button>
        <el-button size="small" type="success" plain @click="addQuestion('checkbox')">
          <el-icon><Plus /></el-icon> 多选题
        </el-button>
        <el-button size="small" type="warning" plain @click="addQuestion('text')">
          <el-icon><Plus /></el-icon> 填空题
        </el-button>
      </div>
    </div>

    <!-- 空状态：题目列表为空时显示 -->
    <div v-if="questions.length === 0" class="empty-state">
      <svg viewBox="0 0 80 80" fill="none" width="64" height="64">
        <rect x="15" y="10" width="50" height="60" rx="6" stroke="#cbd5e1" stroke-width="2" fill="#f8fafc" />
        <line x1="25" y1="28" x2="55" y2="28" stroke="#e2e8f0" stroke-width="2" stroke-linecap="round" />
        <line x1="25" y1="38" x2="48" y2="38" stroke="#e2e8f0" stroke-width="2" stroke-linecap="round" />
        <circle cx="28" cy="52" r="3" fill="#e2e8f0" />
        <circle cx="38" cy="52" r="3" fill="#e2e8f0" />
      </svg>
      <span>点击上方按钮添加题目</span>
    </div>

    <!-- 遍历已添加的题目，每道题一个卡片 -->
    <div v-for="(q, index) in questions" :key="q.id" class="question-card">
      <!-- 卡片头部：序号、类型标签、移动和删除按钮 -->
      <div class="q-header">
        <div class="q-header-left">
          <span class="q-number">{{ index + 1 }}.</span>
          <el-tag :type="typeColors[q.type] as any" size="small" effect="light" round>
            {{ typeLabels[q.type] }}
          </el-tag>
        </div>
        <div class="q-actions">
          <el-button :icon="ArrowUp" size="small" text :disabled="index === 0" @click="moveQuestion(index, -1)" />
          <el-button :icon="ArrowDown" size="small" text :disabled="index === questions.length - 1" @click="moveQuestion(index, 1)" />
          <el-button :icon="Delete" size="small" text type="danger" @click="removeQuestion(index)" />
        </div>
      </div>

      <!-- 卡片正文 -->
      <div class="q-body">
        <!-- 题目标题输入 + 是否必答 -->
        <div class="q-title-row">
          <el-input v-model="q.title" placeholder="请输入题目" size="default" class="q-title-input" />
          <el-checkbox v-model="q.required" class="required-checkbox">必答</el-checkbox>
        </div>

        <!-- 选项编辑（仅选择类题目） -->
        <template v-if="q.type !== 'text'">
          <div v-for="(opt, oi) in q.options" :key="oi" class="option-row">
            <div class="option-prefix">
              <el-radio v-if="q.type === 'radio'" disabled :model-value="false" />
              <el-checkbox v-else disabled :model-value="false" />
            </div>
            <el-input v-model="opt.label" placeholder="选项内容" size="small" class="option-input" />
            <el-button :icon="Delete" size="small" text type="danger" @click="removeOption(q, oi)" />
          </div>
          <el-button size="small" text type="primary" class="add-option-btn" @click="addOption(q)">
            + 添加选项
          </el-button>
        </template>

        <!-- 填空题预览 -->
        <template v-else>
          <div class="text-preview">
            <el-input disabled placeholder="用户将输入文本回答" size="small" />
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.question-editor { width: 100%; }
.toolbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; flex-wrap: wrap; gap: 8px; }
.toolbar-title { font-size: 14px; font-weight: 600; color: #a78bfa; }
.toolbar-actions { display: flex; gap: 8px; }
.empty-state { text-align: center; padding: 50px 0; color: #a78bfa; display: flex; flex-direction: column; align-items: center; gap: 12px; font-size: 14px; }
.question-card { border: 1px solid #f3e8ff; border-radius: 14px; margin-bottom: 14px; overflow: hidden; transition: box-shadow 0.2s ease; }
.question-card:hover { box-shadow: 0 4px 16px rgba(167, 139, 250, 0.08); }
.q-header { background: #faf5ff; padding: 10px 16px; display: flex; align-items: center; gap: 8px; border-bottom: 1px solid #f3e8ff; }
.q-header-left { display: flex; align-items: center; gap: 8px; }
.q-number { font-weight: 700; font-size: 15px; color: #7c3aed; }
.q-actions { margin-left: auto; display: flex; gap: 2px; }
.q-body { padding: 16px; }
.q-title-row { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; }
.q-title-input { flex: 1; }
.required-checkbox { white-space: nowrap; }
.option-row { display: flex; align-items: center; margin-bottom: 8px; gap: 8px; }
.option-prefix { flex-shrink: 0; }
.option-input { flex: 1; max-width: 400px; }
.add-option-btn { margin-top: 4px; margin-left: 32px; }
.text-preview { max-width: 400px; }
</style>
