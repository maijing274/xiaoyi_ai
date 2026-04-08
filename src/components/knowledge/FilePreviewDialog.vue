<template>
  <el-dialog 
    v-model="visible" 
    :title="file?.name || '文件预览'" 
    width="80%" 
    class="file-preview-dialog"
    :close-on-click-modal="true"
    destroy-on-close
    @open="loadSegments"
  >
    <div class="file-preview-content">
      <!-- 文件信息头部 -->
      <div class="file-header">
        <div class="file-icon" :class="file?.type">
          <el-icon size="32"><Document /></el-icon>
        </div>
        <div class="file-info">
          <h3>{{ file?.name }}</h3>
          <div class="file-meta">
            <span v-if="file?.status" class="status-tag" :class="file.status">
              {{ getStatusText(file.status) }}
            </span>
            <span v-if="segments.length > 0" class="segment-count">
              {{ segments.length }} 个分段
            </span>
            <span v-if="totalTokens > 0" class="token-count">
              {{ totalTokens }} tokens
            </span>
            <span v-if="totalWords > 0" class="word-count-total">
              约 {{ totalWords }} 字
            </span>
          </div>
        </div>
      </div>

      <!-- Tab 切换区域 -->
      <div class="preview-tabs">
        <div 
          class="tab-item" 
          :class="{ active: activeTab === 'segments' }"
          @click="activeTab = 'segments'"
        >
          <el-icon><List /></el-icon>
          <span>分段视图</span>
        </div>
        <div 
          class="tab-item" 
          :class="{ active: activeTab === 'fulltext' }"
          @click="activeTab = 'fulltext'"
        >
          <el-icon><Reading /></el-icon>
          <span>全文预览</span>
        </div>
      </div>

      <!-- 分段内容区域 -->
      <div class="segments-container">
        <!-- 单个分段预览模式 (从来源点击进入的) -->
        <div v-if="targetSegment" class="single-segment-view">
          <div class="segment-header-info">
            <div class="segment-badge">#{{ segmentPosition }}</div>
            <h4>分段内容</h4>
          </div>
          <div class="segment-full-content">
            {{ targetSegment.content }}
          </div>
          <div v-if="targetSegment.keywords && targetSegment.keywords.length > 0" class="segment-keywords">
            <span class="label">关键词：</span>
            <el-tag v-for="keyword in targetSegment.keywords" :key="keyword" size="small" type="info">
              {{ keyword }}
            </el-tag>
          </div>
          <div class="segment-stats">
            <span>{{ targetSegment.word_count }} 字</span>
            <span>{{ targetSegment.tokens }} tokens</span>
          </div>
        </div>
        
        <!-- ==================== 分段列表 Tab ==================== -->
        <div v-if="!targetSegment && activeTab === 'segments'" class="preview-list-wrapper">
          <div class="segments-header">
            <h4>文档分段</h4>
            <el-input 
              v-model="searchKeyword" 
              placeholder="搜索分段内容..." 
              :prefix-icon="Search"
              clearable
              class="segment-search"
            />
          </div>

          <!-- 加载状态 -->
          <div v-if="isLoading" class="loading-state">
            <el-skeleton :rows="3" animated />
            <el-skeleton :rows="3" animated style="margin-top: 16px" />
          </div>

          <!-- 分段列表 -->
          <el-scrollbar v-else-if="filteredSegments.length > 0" height="400px">
            <div class="segments-list">
              <div 
                v-for="(segment, index) in filteredSegments" 
                :key="segment.id" 
                class="segment-card"
                :class="{ expanded: expandedSegments.indexOf(segment.id) >= 0 }"
              >
                <div class="segment-header" @click="toggleSegment(segment.id)">
                  <div class="segment-index">#{{ index + 1 }}</div>
                  <div class="segment-preview">
                    {{ getSegmentPreview(segment.content) }}
                  </div>
                  <div class="segment-meta">
                    <span class="word-count">{{ segment.word_count }} 字</span>
                    <span class="token-count">{{ segment.tokens }} tokens</span>
                    <el-icon class="expand-icon">
                      <ArrowDown v-if="expandedSegments.indexOf(segment.id) < 0" />
                      <ArrowUp v-else />
                    </el-icon>
                  </div>
                </div>
                <transition name="expand">
                  <div v-if="expandedSegments.indexOf(segment.id) >= 0" class="segment-content">
                    <div class="content-text">{{ segment.content }}</div>
                    <div v-if="segment.keywords && segment.keywords.length > 0" class="keywords">
                      <span class="label">关键词：</span>
                      <el-tag 
                        v-for="keyword in segment.keywords" 
                        :key="keyword" 
                        size="small"
                        type="info"
                      >
                        {{ keyword }}
                      </el-tag>
                    </div>
                  </div>
                </transition>
              </div>
            </div>
          </el-scrollbar>

          <!-- 空状态 -->
          <div v-else class="empty-state">
            <el-empty :description="isLoading ? '加载中...' : '暂无分段信息'" :image-size="80" />
          </div>
        </div>

        <!-- ==================== 全文预览 Tab ==================== -->
        <div v-if="!targetSegment && activeTab === 'fulltext'" class="fulltext-wrapper">
          <!-- 加载状态 -->
          <div v-if="isLoading" class="loading-state">
            <el-skeleton :rows="5" animated />
            <el-skeleton :rows="5" animated style="margin-top: 16px" />
          </div>

          <!-- 全文内容 -->
          <template v-else-if="segments.length > 0">
            <div class="fulltext-toolbar">
              <div class="toolbar-left">
                <el-icon><Reading /></el-icon>
                <span>共 {{ segments.length }} 个段落，约 {{ totalWords }} 字</span>
              </div>
              <div class="toolbar-right">
                <el-button text size="small" @click="copyFullText">
                  <el-icon><CopyDocument /></el-icon>
                  复制全文
                </el-button>
              </div>
            </div>
            <el-scrollbar height="420px">
              <div class="fulltext-content">
                <div 
                  v-for="(segment, index) in segments" 
                  :key="segment.id" 
                  class="fulltext-paragraph"
                >
                  <span class="paragraph-anchor">#{{ index + 1 }}</span>
                  <div class="paragraph-text">{{ segment.content }}</div>
                </div>
              </div>
            </el-scrollbar>
          </template>

          <!-- 空状态 -->
          <div v-else class="empty-state">
            <el-empty description="暂无文档内容" :image-size="80" />
          </div>
        </div>
      </div>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { Document, Search, ArrowDown, ArrowUp, CopyDocument, List, Reading } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { segmentApi } from '@/api/dify'
import type { Segment } from '@/api/types'

const props = defineProps<{
  visible: boolean
  file: any
  datasetId?: string
  segmentPosition?: number
}>()

const emit = defineEmits<{
  (e: 'update:visible', visible: boolean): void
}>()

const visible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val)
})

// Tab 状态
const activeTab = ref<'segments' | 'fulltext'>('segments')

// 分段数据
const segments = ref<Segment[]>([])
const isLoading = ref(false)
const searchKeyword = ref('')
const expandedSegments = ref<string[]>([])

// 计算属性
const filteredSegments = computed(() => {
  if (!searchKeyword.value) return segments.value
  const keyword = searchKeyword.value.toLowerCase()
  return segments.value.filter(s => 
    s.content.toLowerCase().includes(keyword) ||
    s.keywords?.some(k => k.toLowerCase().includes(keyword))
  )
})

const totalTokens = computed(() => {
  return segments.value.reduce((sum, s) => sum + (s.tokens || 0), 0)
})

const totalWords = computed(() => {
  return segments.value.reduce((sum, s) => sum + (s.word_count || 0), 0)
})

// 全文拼接
const fullText = computed(() => {
  return segments.value.map(s => s.content).join('\n\n')
})

// 目标分段
const targetSegment = computed(() => {
  if (!props.segmentPosition || props.segmentPosition < 1) return null
  return segments.value.find(s => s.position === props.segmentPosition) || segments.value[props.segmentPosition - 1] || null
})

// 加载分段数据
const loadSegments = async () => {
  if (!props.datasetId || !props.file?.id) return

  isLoading.value = true
  segments.value = []
  expandedSegments.value = []
  activeTab.value = 'segments'

  try {
    const result = await segmentApi.list(props.datasetId, props.file.id)
    segments.value = result.data || []
  } catch (error) {
    console.error('Failed to load segments:', error)
  } finally {
    isLoading.value = false
  }
}

// 切换分段展开/收起
const toggleSegment = (segmentId: string) => {
  const index = expandedSegments.value.indexOf(segmentId)
  if (index > -1) {
    expandedSegments.value.splice(index, 1)
  } else {
    expandedSegments.value.push(segmentId)
  }
}

// 获取分段预览文本
const getSegmentPreview = (content: string, maxLength = 100) => {
  if (!content) return ''
  if (content.length <= maxLength) return content
  return content.substring(0, maxLength) + '...'
}

// 获取状态文本
const getStatusText = (status: string) => {
  const statusMap: Record<string, string> = {
    waiting: '等待中',
    indexing: '索引中',
    completed: '已完成',
    error: '错误',
    paused: '已暂停'
  }
  return statusMap[status] || status
}

// 复制全文
const copyFullText = async () => {
  try {
    await navigator.clipboard.writeText(fullText.value)
    ElMessage.success('已复制全文内容到剪贴板')
  } catch {
    // Fallback
    const ta = document.createElement('textarea')
    ta.value = fullText.value
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
    ElMessage.success('已复制全文内容到剪贴板')
  }
}

// 监听对话框打开
watch(() => props.visible, (val) => {
  if (val) {
    loadSegments()
  }
})
</script>

<style lang="less" scoped>
@import '../less/variables.less';

.file-preview-dialog {
  :deep(.el-dialog__body) {
    padding: 0;
    max-height: 80vh;
    overflow: hidden;
  }
}

.file-preview-content {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.file-header {
  display: flex;
  align-items: center;
  gap: @spacing-md;
  padding: @spacing-lg;
  border-bottom: 1px solid @border-color-light;
  background: linear-gradient(135deg, rgba(24, 144, 255, 0.02) 0%, transparent 100%);

  .file-icon {
    width: 56px;
    height: 56px;
    border-radius: @border-radius-md;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;

    &.pdf { background: rgba(255, 77, 79, 0.1); color: @pdf-color; }
    &.doc, &.word { background: rgba(24, 144, 255, 0.1); color: @doc-color; }
    &.txt, &.markdown { background: rgba(82, 196, 26, 0.1); color: @success-color; }
    &.excel { background: rgba(82, 196, 26, 0.1); color: @success-color; }
  }

  .file-info {
    flex: 1;
    min-width: 0;

    h3 {
      margin: 0 0 @spacing-xs;
      font-size: @font-size-lg;
      color: @text-primary;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .file-meta {
      display: flex;
      align-items: center;
      gap: @spacing-lg;
      font-size: @font-size-sm;
      color: @text-tertiary;

      .status-tag {
        padding: 2px 8px;
        border-radius: 10px;
        font-size: 12px;
        
        &.completed { background: rgba(82, 196, 26, 0.1); color: @success-color; }
        &.indexing { background: rgba(24, 144, 255, 0.1); color: @primary-color; }
        &.waiting { background: rgba(250, 173, 20, 0.1); color: @warning-color; }
        &.error { background: rgba(255, 77, 79, 0.1); color: @error-color; }
      }
    }
  }
}

// ==================== Tab 切换 ====================
.preview-tabs {
  display: flex;
  border-bottom: 1px solid @border-color-light;
  padding: 0 @spacing-lg;
  background: #fafbfc;

  .tab-item {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 12px 20px;
    font-size: 14px;
    color: @text-secondary;
    cursor: pointer;
    border-bottom: 2px solid transparent;
    transition: all 0.2s;
    margin-bottom: -1px;

    .el-icon { font-size: 16px; }

    &:hover {
      color: @primary-color;
    }

    &.active {
      color: @primary-color;
      font-weight: 600;
      border-bottom-color: @primary-color;
      background: rgba(24, 144, 255, 0.03);
    }
  }
}

// ==================== 分段视图（原有） ====================
.segments-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: @spacing-lg;
  overflow: hidden;

  .segments-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: @spacing-md;

    h4 {
      margin: 0;
      font-size: @font-size-md;
      font-weight: 600;
      color: @text-primary;
    }

    .segment-search {
      width: 240px;
    }
  }

  .loading-state {
    padding: @spacing-lg;
  }

  .empty-state {
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 1;
    min-height: 200px;
  }
}

.segments-list {
  display: flex;
  flex-direction: column;
  gap: @spacing-sm;
  padding-right: @spacing-sm;
}

.segment-card {
  background: @bg-card;
  border: 1px solid @border-color-light;
  border-radius: @border-radius-md;
  overflow: hidden;
  transition: all @transition-normal;

  &:hover {
    border-color: @primary-color;
    box-shadow: @shadow-sm;
  }

  &.expanded {
    border-color: @primary-color;
    .segment-header {
      background: rgba(24, 144, 255, 0.02);
    }
  }

  .segment-header {
    display: flex;
    align-items: center;
    gap: @spacing-md;
    padding: @spacing-md;
    cursor: pointer;
    transition: background @transition-fast;

    &:hover {
      background: @bg-hover;
    }

    .segment-index {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: linear-gradient(135deg, @primary-color 0%, @primary-color-light 100%);
      color: white;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
      font-weight: 600;
      flex-shrink: 0;
    }

    .segment-preview {
      flex: 1;
      font-size: @font-size-sm;
      color: @text-secondary;
      line-height: 1.5;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .segment-meta {
      display: flex;
      align-items: center;
      gap: @spacing-lg;
      font-size: 13px;
      color: @text-tertiary;
      flex-shrink: 0;

      .expand-icon {
        color: @text-placeholder;
        transition: transform @transition-fast;
      }
    }
  }

  .segment-content {
    padding: 0 @spacing-md @spacing-md;
    padding-left: calc(36px + @spacing-md * 2);

    .content-text {
      padding: @spacing-md;
      background: @bg-secondary;
      border-radius: @border-radius-sm;
      font-size: @font-size-sm;
      color: @text-primary;
      line-height: 1.8;
      white-space: pre-wrap;
      word-break: break-word;
    }

    .keywords {
      margin-top: @spacing-sm;
      display: flex;
      align-items: center;
      gap: @spacing-xs;
      flex-wrap: wrap;

      .label {
        font-size: 12px;
        color: @text-tertiary;
      }

      .el-tag {
        margin: 2px;
      }
    }
  }
}

// ==================== 全文预览 Tab ====================
.fulltext-wrapper {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.fulltext-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: @spacing-md;

  .toolbar-left {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    color: @text-tertiary;
    
    .el-icon {
      color: @primary-color;
      font-size: 16px;
    }
  }

  .toolbar-right {
    display: flex;
    align-items: center;
    gap: 8px;
  }
}

.fulltext-content {
  padding: 4px @spacing-md @spacing-lg 4px;
}

.fulltext-paragraph {
  position: relative;
  padding: 12px 16px 12px 42px;
  margin-bottom: 4px;
  border-radius: 8px;
  transition: background 0.15s;
  line-height: 1.9;

  &:hover {
    background: rgba(24, 144, 255, 0.03);

    .paragraph-anchor {
      opacity: 1;
    }
  }

  .paragraph-anchor {
    position: absolute;
    left: 6px;
    top: 14px;
    font-size: 11px;
    color: @primary-color;
    opacity: 0.3;
    font-weight: 600;
    transition: opacity 0.15s;
    user-select: none;
  }

  .paragraph-text {
    font-size: 14px;
    color: @text-primary;
    white-space: pre-wrap;
    word-break: break-word;
  }

  // 段落间分割线
  & + .fulltext-paragraph {
    border-top: 1px dashed rgba(0, 0, 0, 0.06);
  }
}

// ==================== 展开动画 ====================
.expand-enter-active,
.expand-leave-active {
  transition: all 0.3s ease;
  overflow: hidden;
}

.expand-enter-from,
.expand-leave-to {
  opacity: 0;
  max-height: 0;
  padding-top: 0;
  padding-bottom: 0;
}

.expand-enter-to,
.expand-leave-from {
  opacity: 1;
  max-height: 500px;
}

// ==================== 单个分段预览 ====================
.single-segment-view {
  padding: @spacing-md;
  
  .segment-header-info {
    display: flex;
    align-items: center;
    gap: @spacing-md;
    margin-bottom: @spacing-md;
    
    .segment-badge {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: linear-gradient(135deg, @primary-color 0%, @primary-color-light 100%);
      color: white;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 14px;
      font-weight: 600;
    }
    
    h4 {
      margin: 0;
      font-size: @font-size-md;
      font-weight: 600;
      color: @text-primary;
    }
  }
  
  .segment-full-content {
    padding: @spacing-lg;
    background: @bg-secondary;
    border-radius: @border-radius-md;
    font-size: @font-size-md;
    color: @text-primary;
    line-height: 1.8;
    white-space: pre-wrap;
    word-break: break-word;
    max-height: 400px;
    overflow-y: auto;
  }
  
  .segment-keywords {
    margin-top: @spacing-md;
    display: flex;
    align-items: center;
    gap: @spacing-xs;
    flex-wrap: wrap;
    
    .label {
      font-size: 12px;
      color: @text-tertiary;
    }
    
    .el-tag {
      margin: 2px;
    }
  }
  
  .segment-stats {
    margin-top: @spacing-md;
    display: flex;
    gap: @spacing-xl;
    font-size: @font-size-sm;
    color: @text-tertiary;
  }
}

.preview-list-wrapper {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
</style>
