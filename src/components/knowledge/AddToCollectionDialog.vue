<template>
  <el-dialog 
    v-model="visible" 
    title="" 
    width="640px" 
    class="add-collection-dialog" 
    align-center
    :show-close="false"
  >
    <!-- Header -->
    <div class="dialog-header">
      <div class="header-icon">
        <el-icon><FolderAdd /></el-icon>
      </div>
      <div class="header-text">
        <h3>添加文件</h3>
        <p>将文件添加到合集 "{{ collectionName }}"</p>
      </div>
      <el-button class="close-btn" circle @click="$emit('update:visible', false)">
        <el-icon><Close /></el-icon>
      </el-button>
    </div>

    <!-- Body -->
    <div class="dialog-body">
      <el-tabs v-model="activeTab" class="custom-tabs">
        <el-tab-pane label="上传新文件" name="upload">
          <div class="upload-container">
            <el-upload
              class="premium-upload"
              drag
              multiple
              :auto-upload="false"
              :on-change="handleFileChange"
              :file-list="uploadFiles"
              accept=".txt,.markdown,.mdx,.pdf,.html,.xlsx,.xls,.docx,.csv,.md,.htm"
            >
              <div class="upload-content">
                <div class="upload-icon-wrapper">
                  <el-icon class="upload-icon"><UploadFilled /></el-icon>
                  <div class="icon-ring"></div>
                </div>
                <div class="upload-text">
                  <span class="primary-text">点击或拖拽文件到此处</span>
                  <span class="secondary-text">已支持 TXT、 MARKDOWN、 MDX、 PDF、 HTML、 XLSX、 XLS、 DOCX、 CSV、 MD、 HTM，每个文件不超过 15MB。</span>
                </div>
              </div>
            </el-upload>
          </div>
        </el-tab-pane>

        <el-tab-pane label="从已有文件选择" name="existing">
          <div class="existing-files-container">
            <div class="search-bar">
              <el-input 
                v-model="searchQuery" 
                placeholder="搜索文件名..." 
                :prefix-icon="Search"
                clearable
                class="premium-input"
              />
            </div>
            
            <div class="files-list-wrapper">
              <el-scrollbar height="320px">
                <div v-if="filteredFiles.length > 0" class="files-grid">
                  <div 
                    v-for="file in filteredFiles" 
                    :key="file.id" 
                    class="file-item-card"
                    :class="{ selected: selectedFiles.includes(file.id) }"
                    @click="toggleFileSelection(file.id)"
                  >
                    <div class="file-card-content">
                      <div class="file-icon-wrapper" :class="file.type">
                        <el-icon><Document /></el-icon>
                      </div>
                      <div class="file-info">
                        <span class="file-name">{{ file.name }}</span>
                        <div class="file-meta">
                          <span class="file-source">{{ file.collection }}</span>
                          <span class="file-size" v-if="file.size">{{ file.size }}</span>
                        </div>
                      </div>
                      <div class="selection-indicator">
                        <el-icon v-if="selectedFiles.includes(file.id)"><Check /></el-icon>
                      </div>
                    </div>
                  </div>
                </div>
                <div v-else class="empty-state">
                  <el-empty description="未找到相关文件" :image-size="100" />
                </div>
              </el-scrollbar>
            </div>
            
            <div class="selection-status">
              已选择 <span class="highlight">{{ selectedFiles.length }}</span> 个文件
              <el-button v-if="selectedFiles.length > 0" type="primary" link @click="selectedFiles = []">清空</el-button>
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>
    </div>

    <!-- Footer -->
    <template #footer>
      <div class="dialog-footer">
        <el-button size="large" @click="$emit('update:visible', false)">取消</el-button>
        <el-button 
          size="large" 
          type="primary" 
          @click="confirmAdd"
          :disabled="isSubmitDisabled"
        >
          确认添加
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { FolderAdd, Close, UploadFilled, Search, Document, Check } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useKnowledgeBase } from '@/composables/useKnowledgeBase'

const { uploadFile } = useKnowledgeBase()

const props = defineProps<{
  visible: boolean
  collectionName: string
  collectionId: string  // Dify dataset ID
  recentFiles: any[]
  currentFileIds: (number | string)[] // IDs of files already in the collection
}>()

const emit = defineEmits<{
  (e: 'update:visible', visible: boolean): void
  (e: 'add-files', files: any[]): void
  (e: 'upload-complete'): void // New event to refresh file list
}>()

const visible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val)
})

const activeTab = ref('upload')
const searchQuery = ref('')
const selectedFiles = ref<(number | string)[]>([])
const uploadFiles = ref<any[]>([])
const isUploading = ref(false)
const uploadProgress = ref(0)

// Reset state when dialog opens
watch(() => props.visible, (val) => {
  if (val) {
    activeTab.value = 'upload'
    searchQuery.value = ''
    selectedFiles.value = []
    uploadFiles.value = []
  }
})

// Upload Logic
const handleFileChange = (file: any, fileList: any[]) => {
  const isLt15M = file.size / 1024 / 1024 <= 15
  if (!isLt15M) {
    ElMessage.error(`文件 "${file.name}" 大小不能超过 15MB!`)
    uploadFiles.value = fileList.filter(f => f.uid !== file.uid)
    return
  }
  uploadFiles.value = fileList
}

// Existing Files Logic
const filteredFiles = computed(() => {
  let files = props.recentFiles.filter(f => props.currentFileIds.indexOf(f.id) === -1)
  
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    files = files.filter(f => f.name.toLowerCase().indexOf(query) > -1)
  }
  return files
})

const toggleFileSelection = (id: number | string) => {
  const index = selectedFiles.value.indexOf(id)
  if (index > -1) {
    selectedFiles.value.splice(index, 1)
  } else {
    selectedFiles.value.push(id)
  }
}

// Validation
const isSubmitDisabled = computed(() => {
  if (activeTab.value === 'upload') {
    return uploadFiles.value.length === 0
  } else {
    return selectedFiles.value.length === 0
  }
})

// Confirm Action
const confirmAdd = async () => {
  if (activeTab.value === 'upload') {
    // 上传文件到 Dify
    if (!props.collectionId) {
      ElMessage.error('缺少合集 ID')
      return
    }

    isUploading.value = true
    uploadProgress.value = 0
    const totalFiles = uploadFiles.value.length
    let successCount = 0

    try {
      for (let i = 0; i < uploadFiles.value.length; i++) {
        const f = uploadFiles.value[i]
        try {
          await uploadFile(props.collectionId, f.raw)
          successCount++
        } catch (err: any) {
          console.error(`Upload failed for ${f.name}:`, err)
          // 向上抛出超量错误，让用户直接看到提示拦截
          if (err.message && err.message.includes('空间不足')) {
             ElMessage.error(err.message)
             // 中断剩余文件上传
             break
          } else {
             ElMessage.warning(`文件 ${f.name} 上传失败`)
          }
        }
        uploadProgress.value = Math.round(((i + 1) / totalFiles) * 100)
      }

      if (successCount > 0) {
        ElMessage.success({
          message: `成功上传 ${successCount} 个文件，正在索引中...`,
          duration: 3000
        })
        emit('upload-complete')
      }
      if (successCount < totalFiles) {
        ElMessage.warning(`${totalFiles - successCount} 个文件上传失败`)
      }
    } catch (err) {
      ElMessage.error('上传过程中发生错误')
    } finally {
      isUploading.value = false
      emit('update:visible', false)
    }
  } else {
    // 从existing files 选择（保留原有逻辑）
    const selected = props.recentFiles.filter(f => selectedFiles.value.indexOf(f.id) > -1)
    const filesToAdd = selected.map(f => ({
      ...f,
      type: 'existing'
    }))
    emit('add-files', filesToAdd)
    emit('update:visible', false)
  }
}
</script>

<style lang="less" scoped>
@import '../less/variables.less';

.add-collection-dialog {
  :deep(.el-dialog) {
    border-radius: @border-radius-xl;
    overflow: hidden;
    padding: 0;
  }
  
  :deep(.el-dialog__header) {
    display: none; // Custom header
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
  min-height: 400px;
}

// Custom Tabs
.custom-tabs {
  :deep(.el-tabs__header) {
    margin-bottom: @spacing-lg;
  }
  
  :deep(.el-tabs__nav-wrap::after) {
    height: 1px;
    background-color: @border-color-light;
  }
  
  :deep(.el-tabs__item) {
    font-size: @font-size-md;
    height: 48px;
    margin-right: 24px;
    
    &.is-active {
      font-weight: 600;
    }
  }
}

// Upload Area Styling
.upload-container {
  padding: @spacing-md 0;
  
  .premium-upload {
    :deep(.el-upload-dragger) {
      width: 100%;
      height: 240px;
      border: 2px dashed @border-color;
      border-radius: @border-radius-lg;
      background: @bg-secondary;
      transition: all @transition-normal;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      
      &:hover, &.is-dragover {
        border-color: @primary-color;
        background: rgba(24, 144, 255, 0.02);
        
        .icon-ring {
          transform: scale(1.1);
          opacity: 0.2;
        }
        
        .upload-icon {
          transform: translateY(-2px);
          color: @primary-color;
        }
      }
    }
    
    .upload-content {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: @spacing-lg;
    }
    
    .upload-icon-wrapper {
      position: relative;
      width: 80px;
      height: 80px;
      display: flex;
      align-items: center;
      justify-content: center;
      
      .upload-icon {
        font-size: 48px;
        color: @text-placeholder;
        position: relative;
        z-index: 2;
        transition: all @transition-normal;
      }
      
      .icon-ring {
        position: absolute;
        width: 100%;
        height: 100%;
        border-radius: 50%;
        background: @primary-color;
        opacity: 0.05;
        z-index: 1;
        transition: all @transition-normal;
      }
    }
    
    .upload-text {
      text-align: center;
      
      .primary-text {
        display: block;
        font-size: @font-size-lg;
        font-weight: 500;
        color: @text-primary;
        margin-bottom: @spacing-xs;
      }
      
      .secondary-text {
        display: block;
        font-size: @font-size-sm;
        color: @text-tertiary;
      }
    }
  }
}

// Existing Files Styling
.existing-files-container {
  .search-bar {
    margin-bottom: @spacing-md;
    
    .premium-input {
      :deep(.el-input__wrapper) {
        box-shadow: 0 0 0 1px @border-color-light inset;
        padding: 4px 12px;
        border-radius: @border-radius-md;
        
        &.is-focus {
          box-shadow: 0 0 0 1px @primary-color inset !important;
        }
      }
    }
  }
  
  .files-list-wrapper {
    border: 1px solid @border-color-light;
    border-radius: @border-radius-lg;
    background: @bg-secondary;
    overflow: hidden;
  }
  
  .files-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: @spacing-sm;
    padding: @spacing-md;
  }
  
  .file-item-card {
    background: white;
    border: 1px solid transparent;
    border-radius: @border-radius-md;
    padding: @spacing-sm;
    cursor: pointer;
    transition: all @transition-fast;
    position: relative;
    
    &:hover {
      border-color: @border-color;
      box-shadow: @shadow-sm;
      transform: translateY(-1px);
    }
    
    &.selected {
      border-color: @primary-color;
      background: rgba(24, 144, 255, 0.02);
      
      .selection-indicator {
        opacity: 1;
        transform: scale(1);
      }
    }
    
    .file-card-content {
      display: flex;
      align-items: center;
      gap: @spacing-sm;
    }
    
    .file-icon-wrapper {
      width: 36px;
      height: 36px;
      border-radius: @border-radius-sm;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      
      .el-icon { font-size: 20px; }
      
      &.pdf { background: rgba(255, 77, 79, 0.1); color: #ff4d4f; }
      &.doc { background: rgba(24, 144, 255, 0.1); color: #1890ff; }
      &.txt { background: rgba(82, 196, 26, 0.1); color: #52c41a; }
    }
    
    .file-info {
      flex: 1;
      min-width: 0;
      
      .file-name {
        display: block;
        font-size: @font-size-sm;
        color: @text-primary;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        margin-bottom: 2px;
      }
      
      .file-meta {
        font-size: 10px;
        color: @text-tertiary;
        display: flex;
        gap: 6px;
      }
    }
    
    .selection-indicator {
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: @primary-color;
      color: white;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
      position: absolute;
      top: -6px;
      right: -6px;
      opacity: 0;
      transform: scale(0);
      transition: all @transition-fast;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
  }
  
  .selection-status {
    margin-top: @spacing-sm;
    font-size: @font-size-sm;
    color: @text-secondary;
    display: flex;
    align-items: center;
    justify-content: space-between;
    
    .highlight {
      color: @primary-color;
      font-weight: 600;
      margin: 0 2px;
    }
  }
}

.empty-state {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
  padding: @spacing-xl 0;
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
