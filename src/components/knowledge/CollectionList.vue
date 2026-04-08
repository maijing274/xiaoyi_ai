<template>
  <section class="collections-section">
    <div class="section-header">
      <h2 class="section-title">智能合集</h2>
      <el-button text class="more-btn" @click="$emit('show-all')">
        全部合集 ({{ collections.length }}) <el-icon><ArrowRight /></el-icon>
      </el-button>
    </div>
    
    <!-- 搜索 + 排序控件 -->
    <div class="collections-controls" v-if="!loading && collections.length > 0">
      <el-input 
        v-model="searchText" 
        placeholder="搜索合集..." 
        :prefix-icon="Search"
        clearable
        class="search-input"
      />
      <el-dropdown @command="handleSort" trigger="click">
        <el-button class="sort-btn">
          <el-icon><Sort /></el-icon>
          {{ sortLabel }}
          <el-icon class="arrow"><ArrowDown /></el-icon>
        </el-button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="updated" :class="{ active: sortBy === 'updated' }">最近更新</el-dropdown-item>
            <el-dropdown-item command="name" :class="{ active: sortBy === 'name' }">名称</el-dropdown-item>
            <el-dropdown-item command="files" :class="{ active: sortBy === 'files' }">文件数</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
    
    <div class="collections-grid-wrapper">
      <!-- 骨架屏加载 -->
      <template v-if="loading">
        <div v-for="n in 6" :key="n" class="collection-card skeleton-card">
          <div class="skeleton-icon"></div>
          <div class="skeleton-content">
            <div class="skeleton-line short"></div>
            <div class="skeleton-line"></div>
          </div>
        </div>
      </template>
      
      <template v-else>
        <!-- 创建合集卡片 -->
        <div 
          class="collection-card create-card animate-in" 
          :style="{ animationDelay: '0ms' }"
          @click="$emit('create-collection')"
        >
          <div class="create-icon">
            <el-icon size="32"><Plus /></el-icon>
          </div>
          <span class="create-text">创建新合集</span>
        </div>
        
        <!-- 搜索无结果 -->
        <div v-if="filteredCollections.length === 0 && searchText" class="no-results">
          <el-icon><Search /></el-icon>
          <span>未找到匹配「{{ searchText }}」的合集</span>
        </div>
        
        <!-- 合集卡片列表 -->
        <div 
          v-for="(collection, index) in filteredCollections" 
          :key="collection.id" 
          class="collection-card animate-in"
          :class="{ active: selectedId === collection.id }"
          :style="{ 
            animationDelay: `${(index + 1) * 50}ms`,
            '--theme-color': getTheme(index).color,
            '--theme-bg': getTheme(index).bg
          }"
          @click="$emit('enter-collection', collection)"
        >
          <div class="card-icon">
            <el-icon><Folder /></el-icon>
          </div>
          
          <div class="card-info">
            <div class="info-top">
              <span class="collection-name">{{ collection.name }}</span>
              <div class="card-meta-group">
                <div class="card-meta">
                  <el-icon><Document /></el-icon>
                  <span>{{ collection.fileCount || collection.documentCount || 0 }}</span>
                </div>
                <div class="card-meta" v-if="collection.sizeBytes !== undefined">
                  <el-icon><Coin /></el-icon>
                  <span>{{ formatBytes(collection.sizeBytes) }}</span>
                </div>
              </div>
            </div>
            <div class="card-desc" :title="collection.description">
              {{ collection.description || '暂无简介' }}
            </div>
            <div class="card-time" v-if="collection.modifyTime">
              <el-icon><Clock /></el-icon>
              <span>{{ formatModifyTime(collection.modifyTime) }}</span>
            </div>
          </div>
          
          <el-icon class="arrow-icon"><ArrowRight /></el-icon>
        </div>
      </template>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { ArrowRight, ArrowDown, Plus, Document, Folder, Search, Sort, Clock, Coin } from '@element-plus/icons-vue'
import { formatBytes } from '@/composables/useKnowledgeBase'

const props = defineProps<{
  collections: any[]
  loading: boolean
  selectedId?: number
}>()

defineEmits<{
  (e: 'enter-collection', collection: any): void
  (e: 'create-collection'): void
  (e: 'show-all'): void
}>()

// 搜索
const searchText = ref('')

// 排序
const sortBy = ref<'updated' | 'name' | 'files'>('updated')

const sortLabel = computed(() => {
  const labels: Record<string, string> = { updated: '最近更新', name: '名称', files: '文件数' }
  return labels[sortBy.value]
})

const handleSort = (command: string) => {
  sortBy.value = command as any
}

// 经过搜索+排序后的合集
const filteredCollections = computed(() => {
  let result = [...props.collections]
  
  // 搜索过滤
  if (searchText.value) {
    const q = searchText.value.toLowerCase()
    result = result.filter(c => 
      c.name.toLowerCase().includes(q) || 
      (c.description && c.description.toLowerCase().includes(q))
    )
  }
  
  // 排序
  result.sort((a, b) => {
    if (sortBy.value === 'name') {
      return a.name.localeCompare(b.name, 'zh-CN')
    } else if (sortBy.value === 'files') {
      return (b.documentCount || b.fileCount || 0) - (a.documentCount || a.fileCount || 0)
    } else {
      // 最近更新
      return (b.updatedAt || 0) - (a.updatedAt || 0)
    }
  })
  
  return result
})

// 预定义的主题色
const themes = [
  { color: '#1890ff', bg: '#e6f7ff' },
  { color: '#722ed1', bg: '#f9f0ff' },
  { color: '#52c41a', bg: '#f6ffed' },
  { color: '#fa8c16', bg: '#fff7e6' },
  { color: '#f5222d', bg: '#fff1f0' },
  { color: '#13c2c2', bg: '#e6fffb' },
  { color: '#eb2f96', bg: '#fff0f6' },
]

const getTheme = (index: number) => {
  return themes[index % themes.length]
}

// 格式化修改时间
const formatModifyTime = (timeStr: string): string => {
  if (!timeStr) return ''
  try {
    const date = new Date(timeStr)
    if (isNaN(date.getTime())) return timeStr

    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMin = Math.floor(diffMs / 60000)
    const diffHour = Math.floor(diffMs / 3600000)
    const diffDay = Math.floor(diffMs / 86400000)

    if (diffMin < 1) return '刚刚'
    if (diffMin < 60) return `${diffMin} 分钟前`
    if (diffHour < 24) return `${diffHour} 小时前`
    if (diffDay < 7) return `${diffDay} 天前`

    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    if (date.getFullYear() === now.getFullYear()) {
      return `${month}-${day}`
    }
    return `${date.getFullYear()}-${month}-${day}`
  } catch {
    return timeStr
  }
}
</script>

<style lang="less" scoped>
@import '../less/variables.less';

.collections-section {
  padding: @spacing-lg @spacing-xl;
  
  .section-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: @spacing-lg;
    
    .section-title {
      font-size: 20px;
      font-weight: 600;
      color: @text-primary;
      margin: 0;
      display: flex;
      align-items: center;
      gap: 10px;
      
      &::before {
        content: '';
        display: block;
        width: 6px;
        height: 24px;
        background: linear-gradient(180deg, @primary-color 0%, @primary-color-light 100%);
        border-radius: 3px;
      }
    }
    
    .more-btn {
      color: @text-secondary;
      font-size: 14px;
      transition: color @transition-fast;
      
      &:hover {
        color: @primary-color;
      }
      
      .el-icon {
        margin-left: 2px;
      }
    }
  }
}

.collections-controls {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 0 @spacing-xl @spacing-md;
  
  .search-input {
    width: 260px;
    
    :deep(.el-input__wrapper) {
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.9);
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
    }
  }
  
  .sort-btn {
    color: @text-secondary;
    border: 1px solid @border-color;
    border-radius: 10px;
    background: rgba(255, 255, 255, 0.9);
    padding: 8px 14px;
    font-size: 13px;
    
    .arrow {
      margin-left: 4px;
      font-size: 12px;
    }
    
    &:hover {
      color: @primary-color;
      border-color: @primary-color;
    }
  }
}

.no-results {
  grid-column: 1 / -1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 40px;
  color: @text-tertiary;
  font-size: 14px;
  
  .el-icon {
    font-size: 32px;
  }
}

.collections-grid-wrapper {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 24px;
}

.collection-card {
  position: relative;
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 24px;
  background: #fff;
  border-radius: 20px;
  border: 1px solid rgba(0, 0, 0, 0.06);
  cursor: pointer;
  transition: all @transition-normal;
  height: 160px;
  box-sizing: border-box;
  overflow: hidden;
  
  // 默认主题变量
  --theme-color: @primary-color;
  --theme-bg: #f0f7ff;
  
  &:hover {
    transform: translateY(-6px);
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.08);
    border-color: var(--theme-color); // 使用主题色作为边框颜色
    z-index: 1;
    
    .card-icon {
      transform: scale(1.1) rotate(-5deg);
      background: var(--theme-color);
      color: white;
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.15); // 给图标加点投影
    }
    
    .arrow-icon {
      opacity: 1;
      transform: translateX(0);
      color: var(--theme-color);
    }
    
    .card-info .collection-name {
      color: var(--theme-color);
    }
  }
  
  &.active {
    border-color: var(--theme-color);
    background: var(--theme-bg);
  }
  
  .card-icon {
    width: 64px;
    height: 64px;
    border-radius: 18px;
    background: var(--theme-bg);
    color: var(--theme-color);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 32px;
    flex-shrink: 0;
    transition: all @transition-fast;
  }
  
  .card-info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 8px;
    
    .info-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      
      .collection-name {
        font-size: 18px;
        font-weight: 600;
        color: @text-primary;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        transition: color @transition-fast;
      }
      
      .card-meta-group {
        display: flex;
        gap: 6px;
      }
      
      .card-meta {
        flex-shrink: 0;
        font-size: 13px;
        color: @text-tertiary;
        background: #f5f7fa;
        padding: 4px 10px;
        border-radius: 12px;
        display: flex;
        align-items: center;
        gap: 6px;
        
        .el-icon { font-size: 14px; }
      }
    }
    
    .card-desc {
      font-size: 14px;
      color: @text-secondary;
      line-height: 1.5;
      display: -webkit-box;
      line-clamp: 2;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      text-overflow: ellipsis;
      height: 42px;
    }
    
    .card-time {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      color: @text-tertiary;
      margin-top: 4px;
      
      .el-icon {
        font-size: 13px;
      }
    }
  }
  
  .arrow-icon {
    position: absolute;
    right: 16px;
    top: 50%;
    margin-top: -10px;
    font-size: 20px;
    color: @text-placeholder;
    opacity: 0;
    transform: translateX(-8px);
    transition: all @transition-fast;
  }
  
  // Create Card Styles
  &.create-card {
    border-style: dashed;
    border-color: @border-color;
    justify-content: center;
    gap: 16px;
    
    .create-icon {
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: rgba(0, 0, 0, 0.03);
      color: @text-secondary;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all @transition-fast;
    }
    
    .create-text {
      font-size: 16px;
      font-weight: 500;
      color: @text-secondary;
      transition: color @transition-fast;
    }
    
    &:hover {
      border-color: @primary-color;
      background: rgba(24, 144, 255, 0.02);
      
      .create-icon {
        background: @primary-color;
        color: white;
        transform: rotate(90deg) scale(1.1);
        box-shadow: 0 6px 16px rgba(24, 144, 255, 0.3);
      }
      
      .create-text {
        color: @primary-color;
      }
    }
  }
}

// Skeleton Styles
.skeleton-card {
  pointer-events: none;
  
  .skeleton-icon {
    width: 52px;
    height: 52px;
    border-radius: 14px;
    background: linear-gradient(90deg, #f0f2f5 25%, #e6e8eb 37%, #f0f2f5 63%);
    background-size: 400% 100%;
    animation: skeleton-loading 1.4s ease infinite;
  }
  
  .skeleton-content {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 8px;
    
    .skeleton-line {
      height: 14px;
      border-radius: 4px;
      background: linear-gradient(90deg, #f0f2f5 25%, #e6e8eb 37%, #f0f2f5 63%);
      background-size: 400% 100%;
      animation: skeleton-loading 1.4s ease infinite;
      
      &.short { width: 40%; }
    }
  }
}

@keyframes skeleton-loading {
  0% { background-position: 100% 50%; }
  100% { background-position: 0 50%; }
}

// Animation
.animate-in {
  animation: fadeUp 0.5s ease backwards;
}

@keyframes fadeUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
