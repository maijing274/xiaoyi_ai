<template>
  <div class="app-wrapper">
    <!-- 已登录：显示主应用 -->
    <template v-if="isLoggedIn">
      <KnowledgeBase />
    </template>

    <!-- 未登录：显示登录对话框 -->
    <LoginDialog 
      v-model:visible="showLoginDialog"
      @login-success="onLoginSuccess"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { SwitchButton } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import KnowledgeBase from './KnowledgeBase.vue'
import LoginDialog from './LoginDialog.vue'
import { useAuth } from '@/composables/useAuth'

const { currentUser, isLoggedIn, restoreSession, logout } = useAuth()

const showLoginDialog = ref(false)

// 初始化时恢复登录状态
onMounted(() => {
  restoreSession()
  // 如果已登录，不需要做额外操作，KnowledgeHeader 会显示用户信息
  if (!isLoggedIn.value) {
    showLoginDialog.value = true
  }
})

// 监听登录状态，未登录时显示登录框
watch(isLoggedIn, (loggedIn) => {
  if (!loggedIn) {
    showLoginDialog.value = true
    ElMessage.info('已退出登录')
  }
})

const onLoginSuccess = () => {
  ElMessage.success(`欢迎回来，${currentUser.value?.name || currentUser.value?.username}！`)
}
</script>

<style lang="less">
@import './less/variables.less';

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body {
  width: 100%;
  min-height: 100vh;
  font-family: @font-family;
  background: @bg-primary;
  transition: background-color 0.3s ease, color 0.3s ease;
}

.app-wrapper {
  width: 100%;
  min-height: 100vh;
}

// Element Plus 覆写
.el-button {
  transition: all @transition-normal;
}

.el-dialog {
  border-radius: @border-radius-lg !important;
  
  .el-dialog__header {
    padding: @spacing-lg @spacing-lg @spacing-md;
    
    .el-dialog__title {
      font-weight: 600;
    }
  }
  
  .el-dialog__body {
    padding: @spacing-md @spacing-lg;
  }
  
  .el-dialog__footer {
    padding: @spacing-md @spacing-lg @spacing-lg;
  }
}

.el-dropdown-menu {
  border-radius: @border-radius-md !important;
  box-shadow: @shadow-lg !important;
}

.el-message-box {
  border-radius: @border-radius-lg !important;
}


</style>
