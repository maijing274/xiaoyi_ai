<template>
  <el-dialog 
    v-model="visible" 
    title="" 
    width="420px" 
    class="login-dialog" 
    align-center
    :show-close="false"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
  >
    <!-- Header -->
    <div class="login-header">
      <div class="logo-wrapper">
        <div class="logo-icon">
          <el-icon size="32"><MagicStick /></el-icon>
        </div>
        <div class="logo-glow"></div>
      </div>
      <h2 class="login-title">小艺 AI 知识库</h2>
      <p class="login-subtitle">登录后开始使用智能知识管理</p>
    </div>

    <!-- Form -->
    <div class="login-body">
      <el-form 
        ref="formRef"
        :model="form" 
        :rules="rules"
        label-position="top" 
        class="login-form"
        @submit.prevent="handleLogin"
      >
        <el-form-item label="用户名" prop="username">
          <el-input 
            v-model="form.username" 
            placeholder="请输入域账号" 
            class="premium-input"
            size="large"
            :prefix-icon="User"
          />
        </el-form-item>
        
        <el-form-item label="密码" prop="password">
          <el-input 
            v-model="form.password" 
            type="password" 
            placeholder="请输入域账号密码" 
            class="premium-input"
            size="large"
            :prefix-icon="Lock"
            show-password
            @keyup.enter="handleLogin"
          />
          <div class="form-hint">请使用公司域账号密码登录</div>
        </el-form-item>

        <el-form-item v-if="errorMessage" class="error-item">
          <div class="error-message">
            <el-icon><WarningFilled /></el-icon>
            {{ errorMessage }}
          </div>
        </el-form-item>

        <el-form-item class="submit-item">
          <el-button 
            type="primary" 
            size="large" 
            class="login-btn"
            :loading="isLoading"
            @click="handleLogin"
          >
            {{ isLoading ? '登录中...' : '登录' }}
          </el-button>
        </el-form-item>
      </el-form>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { MagicStick, User, Lock, WarningFilled } from '@element-plus/icons-vue'
import { useAuth } from '@/composables/useAuth'
import type { FormInstance, FormRules } from 'element-plus'

const props = defineProps<{
  visible: boolean
}>()

const emit = defineEmits<{
  (e: 'update:visible', visible: boolean): void
  (e: 'login-success'): void
}>()

const visible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val)
})

const { login, isLoading, error } = useAuth()

const formRef = ref<FormInstance>()
const form = reactive({
  username: '',
  password: ''
})

const errorMessage = ref('')

const rules: FormRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' }
  ]
}

const handleLogin = async () => {
  if (!formRef.value) return
  
  try {
    await formRef.value.validate()
  } catch {
    return
  }

  errorMessage.value = ''
  
  const result = await login(form.username, form.password)
  
  if (result.success) {
    emit('login-success')
    emit('update:visible', false)
    // 重置表单
    form.username = ''
    form.password = ''
  } else {
    errorMessage.value = result.message || '登录失败'
  }
}
</script>

<style lang="less" scoped>
@import './less/variables.less';

.login-dialog {
  :deep(.el-dialog) {
    border-radius: @border-radius-xl;
    overflow: hidden;
    padding: 0;
    background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);
  }
  
  :deep(.el-dialog__header) {
    display: none;
  }
  
  :deep(.el-dialog__body) {
    padding: 0;
  }
}

.login-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: @spacing-xxl @spacing-xl @spacing-lg;
  background: linear-gradient(135deg, rgba(24, 144, 255, 0.08) 0%, rgba(24, 144, 255, 0.02) 100%);
  
  .logo-wrapper {
    position: relative;
    margin-bottom: @spacing-md;
    
    .logo-icon {
      width: 72px;
      height: 72px;
      border-radius: 20px;
      background: linear-gradient(135deg, @primary-color 0%, @primary-color-light 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      box-shadow: 0 8px 24px rgba(24, 144, 255, 0.35);
      position: relative;
      z-index: 1;
    }
    
    .logo-glow {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 100px;
      height: 100px;
      background: radial-gradient(circle, rgba(24, 144, 255, 0.15) 0%, transparent 70%);
      border-radius: 50%;
      animation: pulse-glow 2s ease-in-out infinite;
    }
    
    @keyframes pulse-glow {
      0%, 100% { opacity: 0.5; transform: translate(-50%, -50%) scale(1); }
      50% { opacity: 1; transform: translate(-50%, -50%) scale(1.1); }
    }
  }
  
  .login-title {
    margin: 0;
    font-size: 24px;
    font-weight: 600;
    color: @text-primary;
    letter-spacing: 1px;
  }
  
  .login-subtitle {
    margin: @spacing-xs 0 0;
    font-size: @font-size-sm;
    color: @text-tertiary;
  }
}

.login-body {
  padding: @spacing-xl;
}

.login-form {
  :deep(.el-form-item) {
    margin-bottom: @spacing-lg;
    
    .el-form-item__label {
      font-weight: 500;
      color: @text-primary;
      padding-bottom: 6px;
    }

    .form-hint {
      font-size: 12px;
      color: #909399;
      margin-top: 4px;
      line-height: 1.4;
    }
  }
  
  .premium-input {
    :deep(.el-input__wrapper) {
      box-shadow: 0 0 0 1px #e4e7ed inset !important;
      border-radius: @border-radius-md;
      padding: 4px 12px;
      transition: all @transition-normal;
      background: white !important;
      border: none !important;
      outline: none !important;
      
      &:hover {
        box-shadow: 0 0 0 1px #c0c4cc inset !important;
      }
      
      &.is-focus {
        box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.2), 0 0 0 1px #1890ff inset !important;
      }
    }
    
    // 强制覆盖宿主系统的表单验证样式（绿色边框）
    :deep(.el-input) {
      --el-input-focus-border-color: #1890ff !important;
      --el-input-hover-border-color: #c0c4cc !important;
      --el-input-border-color: #e4e7ed !important;
      
      .el-input__inner {
        border: none !important;
        outline: none !important;
        box-shadow: none !important;
        background: transparent !important;
        
        &:focus {
          border: none !important;
          outline: none !important;
          box-shadow: none !important;
        }
      }
    }
    
    // 覆盖任何可能的绿色验证样式
    :deep(.el-input.is-valid),
    :deep(.el-input.is-success),
    :deep(.el-input--valid),
    :deep(.el-input--success) {
      .el-input__wrapper {
        box-shadow: 0 0 0 1px #e4e7ed inset !important;
      }
      
      &.is-focus .el-input__wrapper,
      .el-input__wrapper.is-focus {
        box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.2), 0 0 0 1px #1890ff inset !important;
      }
    }
    
    :deep(.el-input__prefix) {
      color: @text-tertiary;
    }
  }
  
  .error-item {
    margin-bottom: @spacing-md;
    
    :deep(.el-form-item__content) {
      line-height: 1;
    }
  }
  
  .error-message {
    display: flex;
    align-items: center;
    gap: @spacing-xs;
    padding: @spacing-sm @spacing-md;
    background: rgba(255, 77, 79, 0.08);
    border-radius: @border-radius-md;
    color: #ff4d4f;
    font-size: @font-size-sm;
    width: 100%;
    
    .el-icon {
      font-size: 16px;
    }
  }
  
  .submit-item {
    margin-bottom: 0;
    margin-top: @spacing-xl;
    
    :deep(.el-form-item__content) {
      display: block;
    }
  }
  
  .login-btn {
    width: 100%;
    height: 48px;
    font-size: @font-size-md;
    font-weight: 500;
    border-radius: @border-radius-md;
    background: linear-gradient(135deg, @primary-color 0%, @primary-color-light 100%);
    border: none;
    box-shadow: 0 4px 12px rgba(24, 144, 255, 0.3);
    transition: all @transition-normal;
    
    &:hover {
      transform: translateY(-1px);
      box-shadow: 0 6px 16px rgba(24, 144, 255, 0.4);
    }
    
    &:active {
      transform: translateY(0);
    }
  }
}
</style>
