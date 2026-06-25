<!--
  App.vue - 根组件
  提供路由视图容器和全局路由过渡动画
-->
<script setup lang="ts">
import { RouterView } from 'vue-router'
</script>

<template>
  <!--
    RouterView 用于渲染当前路由匹配的组件
    v-slot="{ Component }" 获取动态组件引用
    Transition 提供 fade 淡入淡出过渡效果，mode="out-in" 让离开动画完成后再进入
  -->
  <RouterView v-slot="{ Component }">
    <Transition name="fade" mode="out-in">
      <component :is="Component" />
    </Transition>
  </RouterView>
</template>

<style>
/* 全局基础样式：让 #app 撑满整个视口 */
html, body, #app {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
}
</style>
