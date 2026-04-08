<template>
  <el-dialog 
    v-model="visible" 
    title="" 
    width="480px" 
    class="create-collection-dialog" 
    align-center
    :show-close="false"
  >
    <!-- Header -->
    <div class="dialog-header">
      <div class="header-icon">
        <el-icon><FolderAdd /></el-icon>
      </div>
      <div class="header-text">
        <h3>创建智能合集</h3>
        <p>整理文件，构建您的知识库</p>
      </div>
      <el-button class="close-btn" circle @click="$emit('update:visible', false)">
        <el-icon><Close /></el-icon>
      </el-button>
    </div>

    <!-- Body -->
    <div class="dialog-body">
      <el-form :model="form" label-position="top" class="premium-form">
        <el-form-item label="合集名称">
          <el-input 
            v-model="form.name" 
            placeholder="输入合集名称" 
            class="premium-input"
          />
        </el-form-item>
        
        <el-form-item label="合集类型">
          <div class="type-selector">
            <div 
              v-for="type in collectionTypes" 
              :key="type.value"
              class="type-item"
              :class="{ active: form.type === type.value }"
              @click="form.type = type.value"
            >
              <div class="type-icon" :class="type.value">
                <el-icon><component :is="type.icon" /></el-icon>
              </div>
              <span class="type-label">{{ type.label }}</span>
            </div>
          </div>
        </el-form-item>
        
        <el-form-item label="描述（可选）">
          <el-input 
            v-model="form.description" 
            type="textarea" 
            :rows="3" 
            placeholder="输入合集描述" 
            class="premium-input"
            resize="none"
          />
        </el-form-item>
      </el-form>
    </div>

    <!-- Footer -->
    <template #footer>
      <div class="dialog-footer">
        <el-button size="large" @click="$emit('update:visible', false)">取消</el-button>
        <el-button 
          size="large" 
          type="primary" 
          @click="handleCreate"
          :disabled="!form.name.trim()"
        >
          创建
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue'
import { FolderAdd, Close, Document, Microphone, Folder, Picture, VideoPlay } from '@element-plus/icons-vue'

const props = defineProps<{
  visible: boolean
}>()

const emit = defineEmits<{
  (e: 'update:visible', visible: boolean): void
  (e: 'create', collection: { name: string, description: string, type: string }): void
}>()

const visible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val)
})

const form = reactive({
  name: '',
  description: '',
  type: 'doc'
})

const collectionTypes = [
  { label: '文档', value: 'doc', icon: Document },
  { label: 'PDF', value: 'pdf', icon: Document },
  { label: '音频', value: 'audio', icon: Microphone },
  { label: '通用', value: 'folder', icon: Folder },
]

// Reset form when dialog opens
watch(() => props.visible, (val) => {
  if (val) {
    form.name = ''
    form.description = ''
    form.type = 'doc'
  }
})

const handleCreate = () => {
  if (!form.name.trim()) return
  
  emit('create', { ...form })
  emit('update:visible', false)
}
</script>

<style lang="less" scoped>
@import '../less/variables.less';

.create-collection-dialog {
  :deep(.el-dialog) {
    border-radius: @border-radius-xl;
    overflow: hidden;
    padding: 0;
  }
  
  :deep(.el-dialog__header) {
    display: none;
  }
  
  :deep(.el-dialog__body) {
    padding: 0;
  }
  
  :deep(.el-dialog__footer) {
    padding: @spacing-md @spacing-lg @spacing-lg;
    border-top: 1px solid @border-color-light;
  }
}

.dialog-header {
  display: flex;
  align-items: center;
  padding: @spacing-lg @spacing-lg @spacing-md;
  background: white;
  border-bottom: 1px solid @border-color-light;
  
  .header-icon {
    width: 48px;
    height: 48px;
    border-radius: @border-radius-md;
    background: linear-gradient(135deg, @primary-color 0%, @primary-color-light 100%);
    display: flex;
    align-items: center;
    justify-content: center;
    margin-right: @spacing-md;
    box-shadow: 0 4px 12px rgba(24, 144, 255, 0.2);
    
    .el-icon {
      font-size: 24px;
      color: white;
    }
  }
  
  .header-text {
    flex: 1;
    
    h3 {
      margin: 0 0 4px;
      font-size: @font-size-xl;
      color: @text-primary;
    }
    
    p {
      margin: 0;
      font-size: @font-size-sm;
      color: @text-tertiary;
    }
  }
  
  .close-btn {
    border: none;
    &:hover { background: @bg-hover; }
  }
}

.dialog-body {
  padding: @spacing-lg;
}

.premium-form {
  :deep(.el-form-item) {
    margin-bottom: @spacing-lg;
    
    .el-form-item__label {
      font-weight: 500;
      color: @text-primary;
      padding-bottom: 8px;
    }
  }
  
  .premium-input {
    :deep(.el-input__wrapper), :deep(.el-textarea__inner) {
      box-shadow: 0 0 0 1px @border-color-light inset;
      border-radius: @border-radius-md;
      padding: 8px 12px;
      transition: all @transition-normal;
      
      &:hover {
        box-shadow: 0 0 0 1px @border-color inset;
      }
      
      &.is-focus, &:focus {
        box-shadow: 0 0 0 1px @primary-color inset !important;
      }
    }
  }
}

.type-selector {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: @spacing-md;
  width: 100%;
  
  .type-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    cursor: pointer;
    padding: @spacing-sm;
    border-radius: @border-radius-md;
    transition: all @transition-normal;
    border: 1px solid transparent;
    
    &:hover {
      background: @bg-hover;
    }
    
    &.active {
      background: rgba(24, 144, 255, 0.05);
      border-color: @primary-color;
      
      .type-label {
        color: @primary-color;
        font-weight: 500;
      }
    }
    
    .type-icon {
      width: 48px;
      height: 48px;
      border-radius: @border-radius-md;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 8px;
      font-size: 24px;
      transition: all @transition-normal;
      
      &.doc { background: rgba(24, 144, 255, 0.1); color: @doc-color; }
      &.pdf { background: rgba(255, 77, 79, 0.1); color: @pdf-color; }
      &.audio { background: rgba(114, 46, 209, 0.1); color: @audio-color; }
      &.folder { background: rgba(250, 173, 20, 0.1); color: @folder-color; }
    }
    
    .type-label {
      font-size: @font-size-sm;
      color: @text-secondary;
      transition: all @transition-normal;
    }
  }
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: @spacing-md;

  .el-button {
    padding: 0 24px;
    min-width: 88px;
  }
}
</style>
