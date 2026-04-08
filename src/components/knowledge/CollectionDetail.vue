<template>
  <div>
    <!-- 合集详情头部 -->
    <header class="kb-header collection-header">
      <div class="header-left">
        <el-button class="back-btn" @click="$emit('back')" text>
          <el-icon size="20"><ArrowLeft /></el-icon>
        </el-button>
      </div>
      <div class="header-center">
        <el-input 
          v-model="query" 
          placeholder="在合集内搜索"
          class="search-input collection-search-input"
          :prefix-icon="Search"
          clearable
        />
      </div>
      <div class="header-right">
        <el-tooltip content="编辑合集" placement="bottom">
          <el-button class="action-icon-btn" @click="$emit('edit-collection')" text>
            <el-icon size="20"><Edit /></el-icon>
          </el-button>
        </el-tooltip>
        <el-tooltip content="删除合集" placement="bottom">
          <el-button class="action-icon-btn danger" @click="$emit('delete-collection')" text>
            <el-icon size="20"><Delete /></el-icon>
          </el-button>
        </el-tooltip>
      </div>
    </header>

    <!-- 合集内容区域 -->
    <section class="collection-content-section">
      <!-- 合集标题 -->
      <h1 class="collection-main-title">{{ collection.name }}</h1>
      
      <!-- 工具栏：全部标签 + 批量操作 + 添加知识 -->
      <div class="collection-toolbar">
        <div class="toolbar-left">
          <span class="filter-label">全部</span>
          <el-button 
            v-if="files.length > 0" 
            text 
            size="small" 
            class="batch-toggle-btn"
            :class="{ active: batchMode }"
            @click="toggleBatchMode"
          >
            <el-icon><Operation /></el-icon>
            {{ batchMode ? '取消批量' : '批量管理' }}
          </el-button>
        </div>
        <div class="toolbar-right">
          <!-- 批量模式下的操作 -->
          <template v-if="batchMode">
            <el-button text size="small" @click="selectAll">
              {{ selectedFiles.length === files.length ? '取消全选' : '全选' }}
            </el-button>
            <el-button 
              type="danger" 
              size="small" 
              :disabled="selectedFiles.length === 0"
              @click="batchRemove"
            >
              <el-icon><Delete /></el-icon>
              删除已选 ({{ selectedFiles.length }})
            </el-button>
          </template>
          <el-button v-else type="primary" class="add-knowledge-btn" text @click="$emit('add-knowledge')">
            <el-icon><Plus /></el-icon>
            添加知识
          </el-button>
        </div>
      </div>

      <!-- 空状态 -->
      <div v-if="files.length === 0" class="empty-state enhanced">
        <div class="empty-illustration">
          <div class="empty-bg-circle"></div>
          <div class="empty-bg-circle small"></div>
          <el-icon class="empty-icon"><FolderOpened /></el-icon>
        </div>
        <h3>暂无内容</h3>
        <p>点击"添加知识"开始添加文件、图片、链接等内容</p>
        <el-button type="primary" class="add-btn-pulse" @click="$emit('add-knowledge')">
          <el-icon><Plus /></el-icon>
          添加知识
        </el-button>
      </div>

      <!-- 文件网格视图 -->
      <div v-else class="collection-files-grid">
        <div 
          v-for="file in files" 
          :key="file.id" 
          class="collection-file-card"
          :class="{ selected: batchMode && isSelected(file.id) }"
          @click="batchMode ? toggleFileSelect(file) : $emit('preview-file', file)"
        >
          <!-- 批量选择复选框 -->
          <div v-if="batchMode" class="batch-checkbox" @click.stop="toggleFileSelect(file)">
            <el-checkbox :model-value="isSelected(file.id)" @click.stop />
          </div>
          <div class="file-card-content">
            <div class="file-icon-wrapper" :class="file.type">
              <el-icon size="32"><Document /></el-icon>
            </div>
            <div class="file-text-content">
              <h4 class="file-title">{{ file.name }}</h4>
            </div>
          </div>
          <div class="file-card-footer">
            <div class="file-tags">
              <!-- 索引状态标签 -->
              <el-tag v-if="file.status === 'indexing'" size="small" type="warning" class="status-tag indexing">
                <el-icon class="is-loading"><Loading /></el-icon>
                索引中
              </el-tag>
              <el-tag v-else-if="file.status === 'completed'" size="small" type="success" class="status-tag">
                已完成
              </el-tag>
              <el-tag v-else-if="file.status === 'error'" size="small" type="danger" class="status-tag">
                索引失败
              </el-tag>
              <el-tag v-else-if="file.status === 'waiting'" size="small" type="info" class="status-tag">
                等待中
              </el-tag>
            </div>
            <div class="file-date-size">
              <span class="file-size" v-if="file.sizeBytes !== undefined">{{ formatBytes(file.sizeBytes) }}</span>
              <span class="file-date">{{ file.date }}</span>
            </div>
          </div>
          <!-- 文件操作菜单 -->
          <el-dropdown class="file-actions-dropdown" trigger="click" @click.stop>
            <el-button class="file-menu-btn" circle size="small" @click.stop>
              <el-icon><More /></el-icon>
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="$emit('preview-file', file)">
                  <el-icon><View /></el-icon>预览
                </el-dropdown-item>
                <el-dropdown-item @click="$emit('remove-file', file)">
                  <el-icon><Delete /></el-icon>移除
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { ArrowLeft, Search, Edit, Delete, Plus, FolderOpened, Document, More, View, Loading, Operation } from '@element-plus/icons-vue'
import { formatBytes } from '@/composables/useKnowledgeBase'

const props = defineProps<{
  collection: any
  searchQuery: string
  files: any[]
}>()

const emit = defineEmits<{
  (e: 'back'): void
  (e: 'update:searchQuery', val: string): void
  (e: 'edit-collection'): void
  (e: 'delete-collection'): void
  (e: 'add-knowledge'): void
  (e: 'preview-file', file: any): void
  (e: 'remove-file', file: any): void
  (e: 'batch-remove-files', files: any[]): void
}>()

const query = computed({
  get: () => props.searchQuery,
  set: (val) => emit('update:searchQuery', val)
})

// 批量管理
const batchMode = ref(false)
const selectedFiles = ref<any[]>([])

const toggleBatchMode = () => {
  batchMode.value = !batchMode.value
  if (!batchMode.value) {
    selectedFiles.value = []
  }
}

const isSelected = (fileId: string) => {
  return selectedFiles.value.some(f => f.id === fileId)
}

const toggleFileSelect = (file: any) => {
  const idx = selectedFiles.value.findIndex(f => f.id === file.id)
  if (idx > -1) {
    selectedFiles.value.splice(idx, 1)
  } else {
    selectedFiles.value.push(file)
  }
}

const selectAll = () => {
  if (selectedFiles.value.length === props.files.length) {
    selectedFiles.value = []
  } else {
    selectedFiles.value = [...props.files]
  }
}

const batchRemove = () => {
  if (selectedFiles.value.length === 0) return
  emit('batch-remove-files', [...selectedFiles.value])
  selectedFiles.value = []
  batchMode.value = false
}
</script>

<style lang="less" scoped>
@import '../less/variables.less';

// 顶部导航 (部分复用)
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
}

// 合集详情头部
.collection-header {
  .header-left {
    display: flex;
    align-items: center;
  }
  
  .back-btn {
    color: @text-secondary;
    padding: 8px;
    min-width: auto;
    
    &:hover {
      color: @primary-color;
      background: rgba(24, 144, 255, 0.05);
    }
  }
  
  .action-icon-btn {
    color: @text-secondary;
    padding: 8px;
    min-width: auto;
    
    &:hover {
      color: @primary-color;
      background: rgba(24, 144, 255, 0.05);
    }
    
    &.danger:hover {
      color: @error-color;
      background: rgba(255, 77, 79, 0.05);
    }
  }
  
  .collection-search-input {
    width: 280px;
    
    :deep(.el-input__wrapper) {
      border-radius: @border-radius-lg;
      background: rgba(255, 255, 255, 0.95);
    }
  }
  
  .header-center {
    display: flex;
    justify-content: center;
    flex: 1;
  }
  
  .header-right {
    display: flex;
    align-items: center;
    gap: @spacing-sm;
  }
}

// 合集内容区域
.collection-content-section {
  padding: @spacing-lg @spacing-xl;
  
  .collection-main-title {
    font-size: 28px;
    font-weight: 600;
    color: @text-primary;
    margin: 0 0 @spacing-lg;
  }
  
  .collection-toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: @spacing-lg;
    padding-bottom: @spacing-md;
    border-bottom: 1px solid @border-color;
    
    .toolbar-left {
      display: flex;
      align-items: center;
      gap: 12px;
      
      .filter-label {
        font-size: @font-size-md;
        font-weight: 500;
        color: @text-primary;
      }
      
      .batch-toggle-btn {
        color: @text-secondary;
        font-size: 13px;
        border-radius: 8px;
        padding: 4px 10px;
        
        &:hover {
          color: @primary-color;
          background: rgba(24, 144, 255, 0.06);
        }
        
        &.active {
          color: @primary-color;
          background: rgba(24, 144, 255, 0.1);
        }
      }
    }
    
    .toolbar-right {
      .add-knowledge-btn {
        font-size: @font-size-md;
        font-weight: 500;
        
        .el-icon {
          margin-right: 4px;
        }
      }
    }
  }
}

// 合集内文件网格
.collection-files-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: @spacing-md;
}

.collection-file-card {
  background: @bg-card;
  border-radius: @border-radius-lg;
  padding: @spacing-md;
  cursor: pointer;
  transition: all @transition-normal;
  box-shadow: @shadow-card;
  position: relative;
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: @shadow-md;
    
    .file-actions-dropdown {
      opacity: 1;
    }
  }
  
  .file-card-content {
    display: flex;
    gap: @spacing-md;
    margin-bottom: @spacing-md;
    
    .file-icon-wrapper {
      flex-shrink: 0;
      width: 48px;
      height: 48px;
      border-radius: @border-radius-md;
      display: flex;
      align-items: center;
      justify-content: center;
      
      &.pdf {
        background: rgba(255, 77, 79, 0.1);
        color: @pdf-color;
      }
      
      &.doc {
        background: rgba(24, 144, 255, 0.1);
        color: @doc-color;
      }
      
      &.txt {
        background: rgba(82, 196, 26, 0.1);
        color: @success-color;
      }
      
      &.audio {
        background: rgba(114, 46, 209, 0.1);
        color: @audio-color;
      }
    }
    
    .file-text-content {
      flex: 1;
      min-width: 0;
      
      .file-title {
        font-size: @font-size-md;
        font-weight: 500;
        color: @text-primary;
        margin: 0;
        line-height: 1.4;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
    }
  }
  
  .file-card-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    
    .file-tags {
      display: flex;
      gap: @spacing-xs;
      flex-wrap: wrap;
      
      .el-tag {
        border-radius: @border-radius-sm;
      }
    }
    
    .file-date-size {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 6px;
      
      .file-date {
        font-size: @font-size-xs;
        color: @text-tertiary;
        flex-shrink: 0;
      }
      
      .file-size {
        font-size: @font-size-xs;
        color: @text-secondary;
        font-weight: 500;
      }
    }
  }
  
  .file-actions-dropdown {
    position: absolute;
    top: @spacing-sm;
    right: @spacing-sm;
    opacity: 0;
    transition: opacity @transition-fast;
    
    .file-menu-btn {
      background: rgba(255, 255, 255, 0.9);
      border: none;
      box-shadow: @shadow-sm;
      
      &:hover {
        background: @bg-secondary;
      }
    }
  }
  
  // 批量选择复选框
  .batch-checkbox {
    position: absolute;
    top: 12px;
    left: 12px;
    z-index: 2;
  }
  
  &.selected {
    border: 2px solid @primary-color;
    background: rgba(24, 144, 255, 0.03);
    box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.1);
  }
}

// 空状态
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: @spacing-xxl * 2;
  text-align: center;
  border-radius: @border-radius-lg;
  background: white; // 确保空状态有背景
  
  .empty-icon {
    font-size: 64px;
    color: @text-tertiary;
    margin-bottom: @spacing-lg;
  }
  
  h3 {
    font-size: @font-size-lg;
    color: @text-primary;
    margin: 0 0 @spacing-sm;
  }
  
  p {
    font-size: @font-size-md;
    color: @text-tertiary;
    margin: 0 0 @spacing-lg;
  }
  
  // 增强版样式
  &.enhanced {
    .empty-illustration {
      position: relative;
      margin-bottom: @spacing-xl;
      
      .empty-bg-circle {
        position: absolute;
        width: 120px;
        height: 120px;
        border-radius: 50%;
        background: linear-gradient(135deg, rgba(24, 144, 255, 0.1) 0%, rgba(24, 144, 255, 0.05) 100%);
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        animation: breathe 3s ease-in-out infinite;
        
        &.small {
          width: 80px;
          height: 80px;
          background: linear-gradient(135deg, rgba(24, 144, 255, 0.15) 0%, rgba(24, 144, 255, 0.08) 100%);
          animation-delay: 0.5s;
        }
      }
      
      .empty-icon {
        position: relative;
        z-index: 1;
        font-size: 56px;
        color: @primary-color;
        margin-bottom: 0;
      }
    }
    
    @keyframes breathe {
      0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: 0.6; }
      50% { transform: translate(-50%, -50%) scale(1.1); opacity: 1; }
    }
  }
}

// 添加按钮脉冲效果
.add-btn-pulse {
  position: relative;
  overflow: visible;
  
  &::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    border-radius: inherit;
    animation: btnPulse 2s ease-in-out infinite;
    pointer-events: none;
  }
  
  @keyframes btnPulse {
    0%, 100% { box-shadow: 0 0 0 0 rgba(24, 144, 255, 0.4); }
    50% { box-shadow: 0 0 0 8px rgba(24, 144, 255, 0); }
  }
}
</style>
