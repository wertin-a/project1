/**
 * API 层 — 封装所有后端接口调用
 * 请求统一经过 nginx 反向代理转发到后端 OSAP 服务
 * 后端统一响应格式: { code: 1, msg: "success", data: T }
 */

// 基础 URL（空字符串表示同域请求，由 nginx 代理转发）
const BASE_URL = ''

/**
 * 通用请求函数
 * 自动携带 token 认证头，统一处理错误响应和 401 未授权
 * @param url 请求路径
 * @param options fetch 选项（如 method、body）
 * @returns 泛型 T 类型的响应 data 字段
 */
async function request<T>(url: string, options?: RequestInit): Promise<T> {
  // 从 localStorage 获取 token 并添加到请求头
  const token = localStorage.getItem('token')
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
  // FormData 请求不需要手动设置 Content-Type（由浏览器自动设置）
  if (options?.body instanceof FormData) delete headers['Content-Type']

  let res: Response
  try {
    res = await fetch(`${BASE_URL}${url}`, { ...options, headers })
  } catch {
    throw new Error('无法连接到服务器，请检查网络连接')
  }

  // 处理 HTTP 错误状态码
  if (!res.ok) {
    // 401 表示 token 过期，清除本地存储并跳转登录页
    if (res.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('__currentUser')
      window.location.href = '/login'
      throw new Error('登录已过期，请重新登录')
    }
    throw new Error(`请求失败 (${res.status})`)
  }

  // 解析 JSON 响应体
  let result: any
  try {
    result = await res.json()
  } catch {
    throw new Error('服务器返回格式错误')
  }

  // 业务状态码检查（code !== 1 表示业务错误）
  if (result.code !== 1) throw new Error(result.msg || '请求失败')
  return result.data as T
}

/**
 * URL 查询参数构建辅助函数
 * 过滤掉 undefined、null 和空字符串的值
 * @param params 参数字典
 * @returns 格式如 "?key1=value1&key2=value2" 的查询字符串
 */
function qs(params: Record<string, any>): string {
  const s = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') s.append(k, String(v))
  })
  const str = s.toString()
  return str ? '?' + str : ''
}

/**
 * API 对象 — 按模块组织所有后端接口
 */
export const api = {

  // ==================== 1. 认证模块 ====================

  /**
   * 密码登录
   * POST /auth/password-login
   * 登录成功后将 token 和用户信息存入 localStorage
   * @param username 用户名
   * @param password 密码
   * @returns 用户信息和 token
   */
  async login(username: string, password: string): Promise<{ user: any; token: string }> {
    const data = await request<any>('/auth/password-login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    })
    // 统一将角色名转为小写
    const user = { ...data.user, role: data.user?.role?.toLowerCase() }
    localStorage.setItem('token', data.token)
    localStorage.setItem('__currentUser', JSON.stringify(user))
    return { user, token: data.token }
  },

  /**
   * 用户注册
   * POST /auth/register
   * @param data 注册信息（用户名、密码、手机号、验证码、可选邮箱）
   */
  async register(data: { username: string; password: string; phone: string; code: string; email?: string }) {
    await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  /**
   * 发送短信验证码
   * POST /auth/sendcode
   * @param phone 手机号
   */
  async sendVerificationCode(phone: string): Promise<void> {
    await request('/auth/sendcode' + qs({ phone }), { method: 'POST' })
  },

  /**
   * 从 localStorage 获取当前登录用户信息
   * @returns 用户对象或 null
   */
  getCurrentUser(): any {
    const raw = localStorage.getItem('__currentUser')
    return raw ? JSON.parse(raw) : null
  },

  /**
   * 退出登录
   * POST /auth/logout
   * 调用后端登出接口后清除本地存储中的用户信息
   */
  async logout(): Promise<void> {
    try {
      const token = localStorage.getItem('token')
      await fetch('/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      })
    } catch { /* 忽略网络错误，本地清理即可 */ }
    localStorage.removeItem('token')
    localStorage.removeItem('__currentUser')
  },

  // ==================== 2. 问卷 CRUD ====================

  /**
   * 分页查询当前用户的问卷列表
   * GET /user/survey/surveys
   * @param params 查询条件（状态、关键词、页码、每页条数）
   * @returns 问卷列表和总数
   */
  async getSurveys(params?: { status?: string; keyword?: string; page?: number; pageSize?: number }): Promise<{ list: any[]; total: number }> {
    const data = await request<any>('/user/survey/surveys' + qs({
      page: params?.page || 1,
      size: params?.pageSize || 20,
      status: params?.status,
      keyword: params?.keyword,
    }))
    // 统一将状态和类型转为小写
    const records = (data.records || []).map((r: any) => ({
      ...r, status: r.status?.toLowerCase(), type: r.type?.toLowerCase(),
    }))
    return { list: records, total: data.total || 0 }
  },

  /**
   * 获取问卷详情（含题目列表）
   * GET /user/survey/surveys/{id}
   * @param id 问卷 ID
   * @returns 问卷完整信息
   */
  async getSurveyById(id: number): Promise<any> {
    const data = await request<any>(`/user/survey/surveys/${id}`)
    if (data) {
      data.status = data.status?.toLowerCase()
      data.type = data.type?.toLowerCase()
      data.questionList?.forEach((q: any) => { q.type = q.type?.toLowerCase() })
    }
    return data
  },

  /**
   * 创建问卷
   * POST /user/survey/surveys
   * @param survey 问卷数据
   * @returns 创建后的问卷信息
   */
  async createSurvey(survey: any): Promise<any> {
    const data = await request<any>('/user/survey/surveys', {
      method: 'POST', body: JSON.stringify(survey),
    })
    if (data) { data.status = data.status?.toLowerCase(); data.type = data.type?.toLowerCase() }
    return data
  },

  /**
   * 更新问卷基本信息
   * PUT /user/survey/surveys/{id}
   * @param id 问卷 ID
   * @param data 要更新的字段
   */
  async updateSurvey(id: number, data: any): Promise<void> {
    await request(`/user/survey/surveys/${id}`, { method: 'PUT', body: JSON.stringify(data) })
  },

  /**
   * 删除问卷
   * DELETE /user/survey/surveys/{id}
   * @param id 问卷 ID
   */
  async deleteSurvey(id: number): Promise<void> {
    await request(`/user/survey/surveys/${id}`, { method: 'DELETE' })
  },

  /**
   * 发布问卷（草稿 → 已发布）
   * PUT /user/survey/surveys/{id}/publish
   * @param id 问卷 ID
   */
  async publishSurvey(id: number): Promise<void> {
    await request(`/user/survey/surveys/${id}/publish`, { method: 'PUT' })
  },

  /**
   * 关闭问卷（已发布 → 已关闭）
   * PUT /user/survey/surveys/{id}/close
   * @param id 问卷 ID
   */
  async closeSurvey(id: number): Promise<void> {
    await request(`/user/survey/surveys/${id}/close`, { method: 'PUT' })
  },

  // ==================== 3. 答卷模块 ====================

  /**
   * 获取问卷填写页数据（含题目列表）
   * GET /user/fill/surveys/{id}/fill
   * @param surveyId 问卷 ID
   * @returns 填写页所需的数据
   */
  async getFillSurvey(surveyId: number): Promise<any> {
    const data = await request<any>(`/user/fill/surveys/${surveyId}/fill`)
    data?.questions?.forEach((q: any) => { q.type = q.type?.toLowerCase() })
    return data
  },

  /**
   * 提交答卷
   * POST /user/fill/surveys/{id}/responses
   * @param surveyId 问卷 ID
   * @param answers 答案列表
   * @param duration 填写用时（秒）
   * @param respondentName 填写人姓名（匿名问卷可省略）
   * @returns 提交结果
   */
  async submitResponse(surveyId: number, answers: any[], duration: number, respondentName?: string): Promise<any> {
    return request(`/user/fill/surveys/${surveyId}/responses`, {
      method: 'POST',
      body: JSON.stringify({
        answers,
        duration,
        respondentName: respondentName || '',
        // 幂等键，防止重复提交
        idempotencyKey: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      }),
    })
  },

  /**
   * 获取答卷详情
   * GET /user/fill/surveys/{id}/responses/{responseId}
   * @param surveyId 问卷 ID
   * @param responseId 答卷 ID
   * @returns 答卷完整信息（含每道题的答案）
   */
  async getResponseDetail(surveyId: number, responseId: number): Promise<any> {
    return request(`/user/fill/surveys/${surveyId}/responses/${responseId}`)
  },

  /**
   * 获取待填问卷列表
   * GET /user/fill/surveys/my-assigned
   * @param params 分页参数
   * @returns 分页结果
   */
  async getMyAssignedSurveys(params?: { page?: number; size?: number }): Promise<{ records: any[]; total: number }> {
    const data = await request<any>('/user/fill/surveys/my-assigned' + qs({ page: params?.page || 1, size: params?.size || 20 }))
    const records = (data.records || []).map((r: any) => ({ ...r, type: r.type?.toLowerCase(), status: r.status?.toLowerCase(), createAt: r.createdAt || r.createAt }))
    return { records, total: data.total || 0 }
  },

  /**
   * 获取已提交问卷列表
   * GET /user/fill/surveys/my-submitted
   * @param params 分页参数
   * @returns 分页结果
   */
  async getMySubmittedSurveys(params?: { page?: number; size?: number }): Promise<{ records: any[]; total: number }> {
    const data = await request<any>('/user/fill/surveys/my-submitted' + qs({ page: params?.page || 1, size: params?.size || 20 }))
    const records = (data.records || []).map((r: any) => ({ ...r, type: r.type?.toLowerCase(), status: r.status?.toLowerCase(), createAt: r.createdAt || r.createAt }))
    return { records, total: data.total || 0 }
  },

  // ==================== 4. 题目管理 ====================

  /**
   * 创建题目
   * POST /user/question/surveys/{surveyId}/questions
   * @param surveyId 问卷 ID
   * @param question 题目数据
   * @returns 创建后的题目信息
   */
  async createQuestion(surveyId: number, question: any): Promise<any> {
    return request(`/user/question/surveys/${surveyId}/questions`, { method: 'POST', body: JSON.stringify(question) })
  },

  /**
   * 删除题目
   * DELETE /user/question/surveys/{surveyId}/questions/{questionId}
   * @param surveyId 问卷 ID
   * @param questionId 题目 ID
   */
  async deleteQuestion(surveyId: number, questionId: number): Promise<void> {
    await request(`/user/question/surveys/${surveyId}/questions/${questionId}`, { method: 'DELETE' })
  },

  // ==================== 5. 数据分析 ====================

  /**
   * 获取问卷统计概览
   * GET /user/analysis/surveys/{id}/overview
   * @param surveyId 问卷 ID
   * @returns 统计数据（总答卷数、完成度、平均用时等）
   */
  async getSurveyOverview(surveyId: number): Promise<any> {
    return request(`/user/analysis/surveys/${surveyId}/overview`)
  },

  /**
   * 获取逐题分析数据
   * GET /user/analysis/surveys/{id}/questions
   * @param surveyId 问卷 ID
   * @returns 每道题的统计分析（选项分布、评分均值等）
   */
  async getQuestionAnalysis(surveyId: number): Promise<any> {
    const data = await request<any>(`/user/analysis/surveys/${surveyId}/questions`)
    data?.questions?.forEach((q: any) => { q.questionType = q.questionType?.toLowerCase() })
    return data
  },

  /**
   * 获取词云数据
   * GET /user/analysis/surveys/{id}/wordcloud
   * @param surveyId 问卷 ID
   * @returns 词频数据（用于文本题答案的可视化）
   */
  async getWordCloud(surveyId: number): Promise<any> {
    return request(`/user/analysis/surveys/${surveyId}/wordcloud`)
  },

  /**
   * 获取答题记录列表（带分页）
   * GET /user/fill/surveys/{surveyId}/responses
   * @param surveyId 问卷 ID
   * @param page 页码
   * @param size 每页条数
   * @returns 分页的答题记录
   */
  async getAnalysisResponses(surveyId: number, page = 1, size = 10): Promise<{ records: any[]; total: number }> {
    const data = await request<any>(`/user/fill/surveys/${surveyId}/responses` + qs({ page, size }))
    return { records: data.records || [], total: data.total || 0 }
  },

  // ==================== 6. 用户管理 ====================

  /**
   * 获取当前用户信息
   * POST /user/user/profile
   * @returns 用户详细信息
   */
  async getUserProfile(): Promise<any> {
    return request('/user/user/profile', { method: 'POST' })
  },

  /**
   * 更新个人资料
   * PUT /user/user/profile
   * @param data 要更新的字段（用户名、邮箱、头像）
   */
  async updateProfile(data: { username?: string; email?: string; image?: string }): Promise<void> {
    await request('/user/user/profile', { method: 'PUT', body: JSON.stringify(data) })
  },

  /**
   * 修改密码
   * POST /user/user/update-password
   * @param oldPassword 原密码
   * @param newPassword 新密码
   */
  async updatePassword(oldPassword: string, newPassword: string): Promise<void> {
    await request('/user/user/update-password', { method: 'POST', body: JSON.stringify({ oldPassword, newPassword }) })
  },

  /**
   * 修改手机号
   * PUT /user/user/update-phone
   * @param oldPhone 原手机号
   * @param newPhone 新手机号
   * @param code 短信验证码
   */
  async updatePhone(oldPhone: string, newPhone: string, code: string): Promise<void> {
    await request('/user/user/update-phone', { method: 'PUT', body: JSON.stringify({ oldPhone, newPhone, code }) })
  },

  // ==================== 7. 文件上传 ====================

  /**
   * 上传文件
   * POST /common/upload
   * @param file 要上传的文件对象
   * @returns 文件的 URL 地址
   */
  async upload(file: File): Promise<string> {
    const fd = new FormData()
    fd.append('file', file)
    return request('/common/upload', { method: 'POST', body: fd })
  },

  // ==================== 8. 模板管理 ====================

  /**
   * 获取问卷模板列表
   * GET /user/survey/templates
   * @param page 页码
   * @param size 每页条数
   * @returns 分页的模板列表
   */
  async getTemplates(page = 1, size = 10): Promise<{ list: any[]; total: number }> {
    const data = await request<any>('/user/survey/templates' + qs({ page, size }))
    return { list: data.records || [], total: data.total || 0 }
  },

  /**
   * 将问卷保存为模板（管理员功能）
   * POST /admin/templates
   * @param data 模板数据（标题、描述、分类、题目列表）
   * @returns 创建的模板信息
   */
  async createTemplateFromSurvey(data: { title: string; description?: string; category?: string; questions: any[] }): Promise<any> {
    return request('/admin/templates', { method: 'POST', body: JSON.stringify(data) })
  },

  /**
   * 删除模板（管理员功能）
   * DELETE /admin/templates/{id}
   * @param id 模板 ID
   */
  async deleteTemplate(id: number): Promise<void> {
    await request(`/admin/templates/${id}`, { method: 'DELETE' })
  },

  /**
   * 应用模板创建问卷
   * POST /user/survey/templates/{templateId}/apply
   * @param templateId 模板 ID
   * @param title 新问卷标题
   * @param description 新问卷说明
   * @returns 创建后的问卷信息
   */
  async applyTemplate(templateId: number, title: string, description?: string): Promise<any> {
    return request(`/user/survey/templates/${templateId}/apply`, {
      method: 'POST',
      body: JSON.stringify({ title, description }),
    })
  },

  // ==================== 9. 管理端 ====================

  /**
   * 管理员获取所有问卷列表
   * GET /admin/surveys
   * @param params 查询条件（状态、关键词、页码、每页条数）
   * @returns 分页的问卷列表
   */
  async adminGetSurveys(params?: { status?: string; keyword?: string; page?: number; size?: number }): Promise<{ list: any[]; total: number }> {
    const data = await request<any>('/admin/surveys' + qs({
      page: params?.page || 1, size: params?.size || 20, status: params?.status, keyword: params?.keyword,
    }))
    const records = (data.records || []).map((r: any) => ({ ...r, status: r.status?.toLowerCase(), type: r.type?.toLowerCase() }))
    return { list: records, total: data.total || 0 }
  },

  /**
   * 管理员强制删除问卷
   * DELETE /admin/surveys/{id}
   * @param id 问卷 ID
   */
  async adminDeleteSurvey(id: number): Promise<void> {
    await request(`/admin/surveys/${id}`, { method: 'DELETE' })
  },

  /**
   * 管理员获取用户列表
   * GET /admin/users
   * @param params 查询条件（关键词、状态、页码、每页条数）
   * @returns 分页的用户列表
   */
  async adminGetUsers(params?: { keyword?: string; status?: string; page?: number; size?: number }): Promise<{ list: any[]; total: number }> {
    const data = await request<any>('/admin/users' + qs({
      page: params?.page || 1, size: params?.size || 20, keyword: params?.keyword, status: params?.status,
    }))
    return { list: data.records || [], total: data.total || 0 }
  },

  /**
   * 管理员修改用户状态（启用/禁用）
   * PUT /admin/users/{id}/status
   * @param id 用户 ID
   * @param status 目标状态 ACTIVE / DISABLED
   */
  async adminUpdateUserStatus(id: number, status: string): Promise<void> {
    await request(`/admin/users/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) })
  },

  /**
   * 管理员删除用户
   * DELETE /admin/user/{id}
   * @param id 用户 ID
   */
  async adminDeleteUser(id: number): Promise<void> {
    await request(`/admin/user/${id}`, { method: 'DELETE' })
  },
}
