<template>
  <header class="kb-header">
    <div class="header-left">
      <h1 class="logo">
        <el-icon class="logo-icon"><Collection /></el-icon>
        AI 知识库
      </h1>
    </div>
    <div class="header-center">
      <el-input 
        v-model="searchModel" 
        placeholder="在知识库内搜索..."
        class="search-input"
        :prefix-icon="Search"
        clearable
      />
    </div>
    <div class="header-right">
      <el-dropdown trigger="click" @command="handleCommand">
        <div class="user-avatar-container">
          <el-avatar :size="32" class="header-avatar">
            {{ currentUser?.username?.charAt(0).toUpperCase() }}
          </el-avatar>
        </div>
        <template #dropdown>
          <el-dropdown-menu class="user-dropdown">
            <div class="dropdown-user-info">
              <div class="name">{{ currentUser?.name || currentUser?.username }}</div>
              <div class="id">账号: {{ currentUser?.username }}</div>
            </div>
            <el-dropdown-item divided command="logout" class="logout-item">
              <el-icon><SwitchButton /></el-icon>
              退出登录
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Search, Collection, Plus, SwitchButton } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useAuth } from '@/composables/useAuth'

const props = defineProps<{
  modelValue: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'add-knowledge'): void
}>()

const searchModel = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

const { currentUser, logout } = useAuth()

const handleCommand = (command: string) => {
  if (command === 'logout') {
    logout()
    ElMessage.success('已退出登录')
    // 登录状态监听会在 App.vue 中处理跳转
  }
}
</script>

<style lang="less" scoped>
@import '../less/variables.less';

// 顶部导航
.kb-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: @spacing-md @spacing-xl;
  background: @glass-bg;
  backdrop-filter: @glass-blur;
  border-bottom: @glass-border;
  position: sticky;
  top: 0;
  z-index: 100;
  
  .logo {
    display: flex;
    align-items: center;
    gap: @spacing-sm;
    font-size: @font-size-xl;
    font-weight: 600;
    color: @text-primary;
    margin: 0;
    
    .logo-icon {
      color: @primary-color;
    }
  }
  
  .search-input {
    width: 320px;
    
    :deep(.el-input__wrapper) {
      border-radius: @border-radius-lg;
      background: rgba(255, 255, 255, 0.9);
      box-shadow: @shadow-sm;
    }
  }
  
  .header-right {
    display: flex;
    align-items: center;
    gap: @spacing-md;
  }
  
  .user-avatar-container {
    cursor: pointer;
    display: flex;
    align-items: center;
    
    .header-avatar {
      background: linear-gradient(135deg, @primary-color 0%, @primary-color-light 100%);
      color: white;
      font-weight: 600;
      font-size: 14px;
      border: 2px solid rgba(255, 255, 255, 0.8);
      box-shadow: 0 2px 8px rgba(24, 144, 255, 0.2);
      transition: all 0.3s ease;
      
      &:hover {
        transform: scale(1.05);
        box-shadow: 0 4px 12px rgba(24, 144, 255, 0.3);
      }
    }
  }
  
  .add-btn {
    border-radius: @border-radius-md;
    font-weight: 500;
    padding: 10px 20px;
    
    .el-icon {
      margin-right: 4px;
    }
  }
}

// 下拉菜单样式
.user-dropdown {
  padding: 4px 0;
  
  .dropdown-user-info {
    padding: 12px 16px;
    min-width: 160px;
    
    .name {
      font-weight: 600;
      color: @text-primary;
      font-size: 14px;
      margin-bottom: 4px;
    }
    
    .id {
      font-size: 12px;
      color: @text-tertiary;
    }
  }
  
  .logout-item {
    color: #ff4d4f;
    
    &:hover {
      background: rgba(255, 77, 79, 0.08);
      color: #ff4d4f;
    }
    
    .el-icon {
      margin-right: 6px;
    }
  }
}
</style>
