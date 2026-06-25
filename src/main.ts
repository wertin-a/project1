/**
 * main.ts - 应用入口文件
 * 初始化 Vue 3 应用，注册全局插件（Pinia 状态管理、Vue Router、Element Plus UI 库）
 */

import { createApp } from 'vue'
import { createPinia } from 'pinia'               // Pinia 状态管理库
import ElementPlus from 'element-plus'             // Element Plus UI 组件库
import 'element-plus/dist/index.css'               // Element Plus 样式
import zhCn from 'element-plus/es/locale/lang/zh-cn' // 导入中文语言包

import App from './App.vue'       // 根组件
import router from './router'     // 路由配置
import './assets/main.css'        // 全局样式

const app = createApp(App)

// 注册 Pinia 状态管理
app.use(createPinia())
// 注册 Vue Router
app.use(router)
// 注册 Element Plus，配置为中文语言
app.use(ElementPlus, { locale: zhCn })
// 挂载应用到 #app DOM 节点
app.mount('#app')
