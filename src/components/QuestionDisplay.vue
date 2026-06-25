<!--
  QuestionDisplay.vue - 题目展示组件
  用于问卷填写页面，根据题目类型渲染不同的输入控件（单选/多选/填空）
-->
<script setup lang="ts">
import type { Question } from '@/types'

/**
 * props
 * questions: 题目列表
 * answers: 当前答案记录 { 题目ID: 答案值 }
 */
const props = defineProps<{
  questions: Question[]
  answers: Record<string, string | string[]>
}>()

/**
 * emits
 * update:answer: 答案变更事件，由父组件处理状态更新
 */
const emit = defineEmits<{
  'update:answer': [questionId: string, value: string | string[]]
}>()

/** 单选变更处理 */
function onRadioChange(qId: string, val: string) {
  emit('update:answer', qId, val)
}

/** 多选变更处理：选中时添加，取消时移除 */
function onCheckboxChange(qId: string, val: string, checked: boolean) {
  const current = (props.answers[qId] as string[]) || []
  const next = checked ? [...current, val] : current.filter(v => v !== val)
  emit('update:answer', qId, next)
}

/** 文本输入变更处理 */
function onTextChange(qId: string, val: string) {
  emit('update:answer', qId, val)
}
</script>

<template>
  <div class="question-display">
    <!-- 遍历题目列表 -->
    <div v-for="(q, index) in questions" :key="q.id" class="question-item"
      :class="{ 'is-error': !answers[q.id!] && q.required && Object.keys(answers).length > 0 }">
      <!-- 题目标题行：序号 + 必答标记 + 题目文本 + 类型标签 -->
      <div class="q-title">
        <span class="q-number">{{ index + 1 }}.</span>
        <span v-if="q.required" class="required-star">*</span>
        <span class="q-text">{{ q.title }}</span>
        <span class="q-type-tag">
          {{ q.type === 'radio' ? '单选' : q.type === 'checkbox' ? '多选' : q.type === 'rating' ? '评分' : q.type === 'dropdown' ? '下拉' : '填空' }}
        </span>
      </div>

      <!-- 单选题：使用 el-radio-group -->
      <template v-if="q.type === 'radio'">
        <el-radio-group
          :model-value="(answers[q.id!] as string) || ''"
          @change="(val: string | number | boolean) => onRadioChange(String(q.id), String(val))"
          class="q-options"
        >
          <el-radio v-for="opt in q.options" :key="opt.id" :value="String(opt.id)" class="q-option-item">
            {{ opt.label }}
          </el-radio>
        </el-radio-group>
      </template>

      <!-- 多选题：使用 el-checkbox-group -->
      <template v-if="q.type === 'checkbox'">
        <el-checkbox-group
          :model-value="(answers[q.id!] as string[]) || []"
          class="q-options"
        >
          <el-checkbox
            v-for="opt in q.options" :key="opt.id"
            :value="String(opt.id)"
            @change="(val: boolean) => onCheckboxChange(String(q.id), String(opt.id), val)"
            class="q-option-item"
          >
            {{ opt.label }}
          </el-checkbox>
        </el-checkbox-group>
      </template>

      <!-- 填空题：使用 el-input 文本域 -->
      <template v-if="q.type === 'text'">
        <el-input
          :model-value="(answers[q.id!] as string) || ''"
          @input="(val: string) => onTextChange(String(q.id), val)"
          type="textarea" :maxlength="500" :rows="4"
          show-word-limit placeholder="请输入您的回答" class="q-text-input"
        />
      </template>
    </div>
  </div>
</template>

<style scoped>
/* 题目卡片容器 */
.question-item {
  background: #fff;
  border: 1px solid #f3e8ff;
  border-radius: 14px;
  padding: 22px 24px;
  margin-bottom: 16px;
  transition: box-shadow 0.2s ease;
}
.question-item:hover { box-shadow: 0 4px 16px rgba(167, 139, 250, 0.08); }
.question-item.is-error { border-color: #fca5a5; background: #fffbfb; }

.q-title {
  font-size: 15px; font-weight: 600; color: #334155;
  margin-bottom: 14px; display: flex; align-items: baseline; gap: 6px;
}
.q-number { flex-shrink: 0; }
.required-star { color: #f87171; flex-shrink: 0; }
.q-text { flex: 1; }
.q-type-tag {
  font-size: 11px; color: #a78bfa; background: #faf5ff;
  padding: 1px 10px; border-radius: 6px; font-weight: 500; flex-shrink: 0;
}
.q-options { display: flex; flex-direction: column; gap: 10px; }
.q-option-item {
  margin-left: 0 !important; padding: 10px 14px;
  border: 1px solid #f3e8ff; border-radius: 10px;
  transition: all 0.15s ease; width: 100%; display: flex; align-items: center;
}
.q-option-item:hover { border-color: #c084fc; background: #faf5ff; }
.q-option-item:deep(.el-radio__label),
.q-option-item:deep(.el-checkbox__label) { font-size: 14px; color: #334155; }
.q-text-input { max-width: 100%; }
</style>
