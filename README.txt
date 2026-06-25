================================================================================
  在线问卷调查平台 — 项目说明文档
================================================================================

目录：
  1. 项目概述
  2. 技术栈
  3. 项目结构
  4. 功能模块说明
  5. 核心函数详解
  6. 路由设计
  7. 数据流
  8. 部署说明


1. 项目概述
================================================================================

本系统是一个基于 Vue 3 的在线问卷调查平台，提供完整的问卷生命周期管理功能：
创建问卷、编辑问卷、发布问卷、填写问卷、数据分析。系统分为用户端和管理端
两大角色，用户端可以创建和管理自己的问卷，管理端可以查看和管理所有用户的
问卷及用户信息。

前端通过 nginx 反向代理将 API 请求转发到后端 OSAP 服务，后端响应格式统一为：
{ code: 1, msg: "success", data: T }。


2. 技术栈
================================================================================

  - Vue 3 (Composition API + <script setup>)
  - TypeScript
  - Vite (构建工具)
  - Vue Router (Hash 模式路由)
  - Pinia (状态管理)
  - Element Plus (UI 框架，中文语言包)
  - ECharts 5 (数据可视化图表)
  - echarts-wordcloud (词云图插件)
  - fetch (原生 HTTP 请求，无 axios 依赖)


3. 项目结构
================================================================================

project1/
├── index.html                  # 入口 HTML 文件
├── package.json                # 项目依赖配置
├── vite.config.ts              # Vite 构建配置（含 @ 路径别名）
├── tsconfig.json               # TypeScript 配置
├── README.txt                  # 本文件
└── src/
    ├── main.ts                 # 应用入口：注册 Pinia/Router/ElementPlus
    ├── App.vue                 # 根组件（路由视图 + 过渡动画）
    ├── api/
    │   └── index.ts            # API 层：封装所有后端接口调用
    ├── router/
    │   └── index.ts            # 路由配置 + 路由守卫
    ├── stores/
    │   └── user.ts             # 用户状态 Pinia Store
    ├── types/
    │   └── index.ts            # TypeScript 类型定义
    ├── layout/
    │   ├── MainLayout.vue      # 用户端布局（侧边栏 + 顶栏 + 内容区）
    │   └── AdminLayout.vue     # 管理端布局（结构同 MainLayout，菜单不同）
    ├── components/
    │   ├── QuestionDisplay.vue # 题目展示组件（填写页使用）
    │   ├── QuestionEditor.vue  # 题目编辑器组件（创建/编辑页使用）
    │   ├── SurveyChart.vue     # ECharts 仪表盘组件
    │   └── WordCloud.vue       # ECharts 词云组件
    └── views/
        ├── login/
        │   ├── LoginView.vue       # 登录页
        │   └── RegisterView.vue    # 注册页
        └── user/
            ├── UserDashboard.vue   # 用户面板首页
            ├── SurveyList.vue      # 我的问卷列表
            ├── SurveyCreate.vue    # 创建问卷
            ├── SurveyEdit.vue      # 编辑问卷
            ├── SurveyBrowse.vue    # 浏览并填写问卷
            ├── SurveyFill.vue      # 问卷填写页
            ├── SurveyAnalysis.vue  # 问卷分析页
            └── ProfileView.vue     # 个人中心
        └── admin/
            ├── SurveyManagement.vue # 管理端问卷管理
            ├── UserManagement.vue   # 用户管理
            └── TemplateManagement.vue # 模板管理


4. 功能模块说明
================================================================================

4.1 用户认证模块
────────────────────────────────────────────────────────────────────

  功能：登录、注册、短信验证码、登出
  涉及文件：LoginView.vue, RegisterView.vue, stores/user.ts, api/index.ts（认证模块）

  - 登录：支持用户名/密码登录，成功后根据角色跳转到用户端或管理端首页。
  - 注册：填写用户名、密码、手机号、短信验证码完成注册。
  - 短信验证码：点击"获取验证码"按钮发送，60 秒倒计时防止重复发送。
  - 登出：清除本地 token 和用户信息，跳转到登录页。

  认证状态持久化：登录后将 token 存入 localStorage，用户信息存入
  localStorage 的 __currentUser 字段。页面刷新后从 localStorage 恢复
  currentUser 状态。


4.2 问卷管理模块（用户端）
────────────────────────────────────────────────────────────────────

  功能：创建、查看、编辑、删除、发布、关闭问卷
  涉及文件：SurveyList.vue, SurveyCreate.vue, SurveyEdit.vue

  - 创建问卷：两步式表单。
    第一步填写基本信息：标题、说明、发布范围（公开/指定用户）、
    是否匿名、是否允许重新填写。
    第二步使用 QuestionEditor 组件设计题目，支持添加单选题、多选题、
    填空题、评分题、下拉题。
    提交时可选择"保存草稿"或"保存并发布"。

  - 问卷列表：以表格展示当前用户的所有问卷，支持按状态筛选
    （全部/草稿/已发布/已关闭）。列表中的操作按钮根据状态动态显示：
    草稿状态可编辑/发布/删除，已发布状态可关闭/分析，已关闭状态可删除。

  - 编辑问卷：只能编辑草稿状态的问卷。加载现有数据后填入表单，
    更新基本信息，然后重新创建所有题目（删除旧题再新增）。

  - 状态流转：草稿 → 已发布（发布操作）→ 已关闭（关闭操作）


4.3 问卷填写模块
────────────────────────────────────────────────────────────────────

  功能：浏览可填问卷、填写并提交问卷
  涉及文件：SurveyBrowse.vue, SurveyFill.vue, QuestionDisplay.vue

  - 浏览问卷：从后端获取待填问卷列表和已提交问卷列表，分为三类：
    公开问卷（面向所有用户）、指定问卷（仅指定用户可填）、历史问卷（已提交）。
    已提交的问卷如果允许重新填写则显示"重新填写"按钮，否则显示"已填写"（禁用）。

  - 填写问卷：根据问卷的题目列表动态渲染表单，支持多种题型：
    单选题（radio）、多选题（checkbox）、填空题（text input）。
    实时计算完成进度百分比。非匿名问卷需要填写姓名。
    提交时记录填写用时（从进入页面到提交的秒数）。
    后端通过 idempotencyKey 幂等键防止重复提交。


4.4 数据分析模块
────────────────────────────────────────────────────────────────────

  功能：问卷统计概览、逐题分析、词云、答卷详情
  涉及文件：SurveyAnalysis.vue, SurveyChart.vue, WordCloud.vue

  - 统计概览：展示总答卷数、完成度百分比、平均用时三个核心指标。
    使用 SurveyChart 组件（ECharts 仪表盘）可视化完成率和总答卷数。

  - 逐题分析：对每道选择题使用 ECharts 环形饼图展示选项分布，
    下方配合表格显示每个选项的选择次数和占比。
    文本题显示高频词标签。

  - 词云：使用 echarts-wordcloud 渲染文本题答案的词频可视化，
    支持两种数据格式：数组格式 { words: [{ word, count }] }
    和对象格式 { word1: count1, word2: count2 }。
    取前 50 个高频词展示，随机分配淡彩色。

  - 答卷详情：分页展示每份答卷的记录，可点击查看单份答卷的完整
    回答内容（每道题的题目和对应答案）。


4.5 个人中心模块
────────────────────────────────────────────────────────────────────

  功能：个人资料查看/编辑、头像上传、修改密码、修改手机号
  涉及文件：ProfileView.vue

  - 个人资料：用户名、邮箱、手机号展示与编辑。
  - 头像上传：点击头像触发文件选择，上传后自动保存头像 URL。
  - 修改密码：需要原密码和新密码，成功后强制登出重新登录。
  - 修改手机号：需要原手机号接收验证码，验证通过后更换为新手机号。


4.6 用户面板首页
────────────────────────────────────────────────────────────────────

  功能：欢迎语、快捷操作入口、问卷统计、最近问卷
  涉及文件：UserDashboard.vue

  - 欢迎区域：显示用户昵称和当前日期。
  - 快捷操作：三个卡片入口（创建问卷、我的问卷、填写问卷）。
  - 统计卡片：展示已发布、草稿、已关闭三个状态的问卷数量。
  - 最近问卷：展示最近 5 条已发布的问卷，可直接点击跳转填写。


4.7 管理端模块
────────────────────────────────────────────────────────────────────

  功能：全局问卷管理、用户管理、模板管理
  涉及文件：SurveyManagement.vue, UserManagement.vue, TemplateManagement.vue

  - 问卷管理：管理员可以搜索、查看、发布、关闭、删除所有用户的问卷。
    点击问卷行查看详情，并可以将任意问卷"设为模板"供用户端使用。

  - 用户管理：分管理员和普通用户两个列表展示。支持搜索用户名/手机号，
    可以启用/禁用用户，或删除用户。

  - 模板管理：展示所有模板列表，支持删除模板。
    模板由管理员在问卷详情弹窗中创建。


5. 核心函数详解
================================================================================

5.1 API 层 (src/api/index.ts)
────────────────────────────────────────────────────────────────────

  request<T>(url, options?)
    泛型通用请求函数。负责发送 HTTP 请求、自动携带 JWT token、
    统一处理错误响应。流程：获取 token → 添加 Authorization 头 →
    发送 fetch 请求 → 检查 HTTP 状态码（401 自动跳转登录）→
    解析 JSON → 检查业务状态码（code !== 1 抛异常）→ 返回 data 字段。

  qs(params)
    URL 查询参数构建函数。过滤掉 undefined/null/空字符串的值，
    返回格式如 "?key1=value1&key2=value2" 的查询字符串。

  api 对象
    按 9 个模块组织所有后端接口：
    (1) 认证：login, register, sendVerificationCode, getCurrentUser, logout
    (2) 问卷 CRUD：getSurveys, getSurveyById, createSurvey, updateSurvey,
        deleteSurvey, publishSurvey, closeSurvey
    (3) 答卷：getFillSurvey, submitResponse, getResponseDetail,
        getMyAssignedSurveys, getMySubmittedSurveys
    (4) 题目：createQuestion, deleteQuestion
    (5) 分析：getSurveyOverview, getQuestionAnalysis, getWordCloud,
        getAnalysisResponses
    (6) 用户：getUserProfile, updateProfile, updatePassword, updatePhone
    (7) 上传：upload（文件上传，使用 FormData）
    (8) 模板：getTemplates, createTemplateFromSurvey, deleteTemplate, applyTemplate
    (9) 管理端：adminGetSurveys, adminDeleteSurvey, adminGetUsers,
        adminUpdateUserStatus, adminDeleteUser


5.2 路由 (src/router/index.ts)
────────────────────────────────────────────────────────────────────

  createRouter()
    创建 Hash 模式路由实例，配置所有路由表。

  router.beforeEach()
    路由前置守卫。三级检查：
    1. noAuth 标记（登录、注册、填写页）→ 直接放行
    2. requiresAuth 标记且未登录 → 跳转 /login 并携带 redirect 参数
    3. requiresAdmin 标记且非管理员 → 跳转 /dashboard


5.3 用户状态管理 (src/stores/user.ts)
────────────────────────────────────────────────────────────────────

  useUserStore()
    Pinia Store，Composition API 模式。提供：
    - currentUser（ref）：当前用户，从 localStorage 初始化
    - isLoggedIn（computed）：是否已登录
    - isAdmin（computed）：是否为管理员
    - login()：调用 API 登录并更新状态
    - register()：调用 API 注册
    - logout()：调用 API 登出并清空状态
    - updateUser()：本地更新用户信息并同步到 localStorage


5.4 布局组件
────────────────────────────────────────────────────────────────────

  MainLayout.vue
    用户端主布局。包含侧边栏（Logo + 5 个导航菜单项 + 底部用户信息 +
    退出按钮）、顶部标题栏（显示当前路由标题 + 日期）、内容区（router-view
    带 slide-up 过渡动画）。

  AdminLayout.vue
    管理端主布局。结构与 MainLayout 相同，但导航菜单不同（问卷管理、
    用户管理、模板管理、个人中心），顶栏显示"管理端"标签。


5.5 组件文件
────────────────────────────────────────────────────────────────────

  QuestionDisplay.vue
    题目展示组件。接收 questions 和 answers 作为 props，根据题目类型
    （radio/checkbox/text）渲染对应的表单控件。支持单选用 el-radio-group、
    多选用 el-checkbox-group、文本用 el-input。不满足必填时显示错误状态。
    通过 emit("update:answer") 通知父组件答案变更。

  QuestionEditor.vue
    题目编辑器组件。通过 v-model 绑定 Question 数组。提供工具栏按钮：
    添加单选题/多选题/填空题/评分题/下拉题。每题可编辑标题和类型，
    可删除题目，可上下移动题目顺序。单选题/多选题的选项支持添加、删除
    （至少保留 2 项）、编辑文本。空状态时显示引导 SVG 图标。

  SurveyChart.vue
    ECharts 仪表盘组件。接收 stats prop，渲染两个仪表盘 gauge：
    一个显示完成率（百分比），一个显示总答卷数。使用渐变色进度条。

  WordCloud.vue
    ECharts 词云组件。接收 data prop，支持数组格式和对象格式两种输入。
    按词频排序取前 50 个词，随机分配颜色（紫色/粉色/黄色/绿色/蓝色等）。
    无数据时显示"暂无文本数据"提示。


5.6 页面文件
────────────────────────────────────────────────────────────────────

  LoginView.vue
    登录页。表单绑定 username 和 password，提交时调用 userStore.login()。
    登录成功后根据 userStore.isAdmin 决定跳转到 /admin 或 /dashboard，
    优先使用 redirect 查询参数指定的路径。
    页面装饰：浮动模糊彩球背景 + 星星动画。

  RegisterView.vue
    注册页。表单绑定 username, password, phone, email, code。
    发送验证码时校验手机号格式，倒计时 60 秒防刷。
    提交时调用 userStore.register()，成功后跳转到登录页。

  SurveyFill.vue
    问卷填写页。从路由参数获取 surveyId，加载问卷数据后使用
    QuestionDisplay 渲染题目。实时计算完成进度。
    提交时计算用时（秒），调用 api.submitResponse()。
    非匿名问卷强制填写姓名。

  SurveyList.vue
    我的问卷列表页。分页展示当前用户的问卷，支持按状态筛选。
    根据问卷状态动态显示操作按钮：草稿可编辑/发布、已发布可关闭/分析。
    删除前弹出确认对话框。

  SurveyBrowse.vue
    浏览问卷页（填写入口）。加载待填和已提交问卷列表，
    分为公开问卷、指定问卷、历史问卷三个区块分别展示。
    使用 computed 实现前端分页。

  SurveyCreate.vue
    创建问卷页。两步式表单：基本信息 + 题目设计。
    提交时先创建问卷，再逐题创建，可选直接发布。
    支持从模板快速创建：打开模板弹窗→选择模板→设置标题→应用。

  SurveyEdit.vue
    编辑问卷页。只能编辑草稿状态的问卷。
    加载现有数据填充表单，保存时先更新基本信息，再删除旧题并重新创建所有题目。

  SurveyAnalysis.vue
    问卷分析页。并行加载统计概览、逐题分析、词云、答卷列表四类数据。
    逐题分析使用 ECharts 环形饼图，配合选项统计表格。
    文本题显示高频词标签。答卷列表可点击查看详情。

  UserDashboard.vue
    用户面板首页。展示欢迎语、快捷操作入口（三个卡片）、
    问卷状态统计（已发布/草稿/已关闭数量）、最近发布的 5 条问卷。

  ProfileView.vue
    个人中心页。包含三个功能区块：
    1. 头像上传：点击触发文件选择，上传后自动保存
    2. 个人信息编辑：用户名、邮箱、手机号（手机号通过弹窗修改）
    3. 修改密码：需要原密码验证，成功后强制登出

  SurveyManagement.vue
    管理端问卷管理页。展示所有用户的问卷列表，支持关键词搜索。
    点击行查看问卷详情（题目列表、状态信息），可将问卷设为模板。
    支持发布、关闭、删除操作。

  UserManagement.vue
    管理端用户管理页。分管理员和普通用户两个列表展示。
    支持搜索，可启用/禁用用户或删除用户。

  TemplateManagement.vue
    管理端模板管理页。展示所有模板列表，支持删除模板。
    模板由管理员从问卷详情弹窗创建。


6. 路由设计
================================================================================

  路由模式: Hash 模式（URL 中包含 #/）

  路由分类:
  ┌─────────────┬──────────────────┬──────────────────────────────┐
  │ 类型        │ 路径             │ 说明                         │
  ├─────────────┼──────────────────┼──────────────────────────────┤
  │ 公开路由    │ /login           │ 登录页（noAuth）              │
  │             │ /register        │ 注册页（noAuth）              │
  │             │ /fill/:id        │ 问卷填写（noAuth，未登录可填） │
  │             │ /                │ 根路径 → 重定向 /dashboard    │
  ├─────────────┼──────────────────┼──────────────────────────────┤
  │ 用户端      │ /dashboard       │ 我的面板                      │
  │ (requires   │ /surveys         │ 我的问卷                      │
  │  Auth)      │ /surveys/create  │ 创建问卷                      │
  │             │ /surveys/browse  │ 填写问卷                      │
  │             │ /surveys/:id/edit│ 编辑问卷                      │
  │             │ /surveys/:id/    │ 问卷分析                      │
  │             │   analysis       │                              │
  │             │ /profile         │ 个人中心                      │
  ├─────────────┼──────────────────┼──────────────────────────────┤
  │ 管理端      │ /admin/surveys   │ 问卷管理                      │
  │ (requires   │ /admin/surveys/  │ 问卷分析（管理端查看）         │
  │  Auth +     │   :id/analysis   │                              │
  │  requires   │ /admin/users     │ 用户管理                      │
  │  Admin)     │ /admin/templates │ 模板管理                      │
  │             │ /admin/profile   │ 个人中心（管理端）             │
  └─────────────┴──────────────────┴──────────────────────────────┘

  路由守卫逻辑:
    1. 如果路由 meta.noAuth 为 true → 直接放行
    2. 如果路由 meta.requiresAuth 且未登录 → 跳转 /login?redirect=原路径
    3. 如果路由 meta.requiresAdmin 且非管理员 → 跳转 /dashboard
    4. 其他情况放行


7. 数据流
================================================================================

  认证流程:
    登录 → 后端返回 token + user → 存入 localStorage →
    后续请求自动携带 Authorization: Bearer token →
    401 响应时自动清除本地存储并跳转登录页

  问卷创建流程:
    填写表单 → 调用 api.createSurvey() → 获得 surveyId →
    逐题调用 api.createQuestion() → 可选调用 api.publishSurvey()

  问卷填写流程:
    加载问卷（getFillSurvey）→ 用户作答 → 提交答案（submitResponse）
    → 后端通过 idempotencyKey 防止重复提交

  数据分析流程:
    并行加载 overview + questionAnalysis + wordCloud + responses →
    overview 传入 SurveyChart 仪表盘 →
    逐题数据用 ECharts 绘制环形饼图 →
    wordCloud 传入 WordCloud 组件渲染词云


8. 部署说明
================================================================================

  开发环境:
    npm install          # 安装依赖
    npm run dev          # 启动开发服务器（默认端口 8088）

  构建生产版本:
    npm run build        # 构建到 dist/ 目录

  nginx 配置要点:
    前端静态文件部署到 nginx 的 html 目录。
    API 请求通过反向代理转发到后端服务：
      location /auth/ { proxy_pass http://后端地址; }
      location /user/ { proxy_pass http://后端地址; }
      location /admin/ { proxy_pass http://后端地址; }
      location /common/ { proxy_pass http://后端地址; }

  环境要求:
    Node.js >= 16
    npm >= 8
