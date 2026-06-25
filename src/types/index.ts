/**
 * types/index.ts - TypeScript 类型定义
 * 定义应用中使用的核心数据模型接口
 */

/**
 * 用户信息
 * 对应后端 User 实体，用于登录状态管理和个人资料展示
 */
export interface User {
  id: number
  username: string
  status?: number           // 0=正常 1=禁用
  phone?: string
  email?: string
  password?: string
  image?: string            // 头像 URL
  role?: string             // "admin" | "user"
  createAt?: string
  updateAt?: string
  surveyCount?: number
  responseCount?: number
}

/**
 * 题目类型枚举
 * radio=单选题 checkbox=多选题 text=填空题 rating=评分题 dropdown=下拉题
 */
export type QuestionType = 'radio' | 'checkbox' | 'text' | 'rating' | 'dropdown'

/**
 * 题目选项
 * 用于单选题和多选题的选项定义
 */
export interface QuestionOption {
  id?: number
  label: string             // 选项文本
  sortOrder?: number        // 排序序号
}

/**
 * 题目
 * 问卷中的一道题目，包含标题、类型、选项等完整信息
 */
export interface Question {
  id?: number
  type: string              // 题目类型
  title: string             // 题目标题
  required?: boolean        // 是否必答
  sortOrder?: number        // 排序序号
  options?: QuestionOption[]// 选项列表（单选/多选）
  minRating?: number        // 评分题最小值
  maxRating?: number        // 评分题最大值
}
