<template>
  <section class="recent-section">
    <div class="section-header">
      <h2 class="section-title">最近</h2>
    </div>
    <div class="files-grid">
      <div 
        v-for="file in files" 
        :key="file.id" 
        class="file-card"
        :class="[`file-card--${file.type}`]"
        @click="$emit('preview-file', file)"
      >
        <div class="file-preview" :class="file.type">
          <!-- 文件类型角标 -->
          <span class="file-type-badge">{{ file.type.toUpperCase() }}</span>
          <div class="file-type-icon" :class="file.type">
            <el-icon v-if="file.type === 'pdf'" size="32"><Document /></el-icon>
            <el-icon v-else-if="file.type === 'doc'" size="32"><Document /></el-icon>
            <el-icon v-else size="32"><Document /></el-icon>
          </div>
          <!-- 悬浮遮罩 -->
          <div class="file-hover-overlay">
            <el-icon size="24"><View /></el-icon>
            <span>点击预览</span>
          </div>
        </div>
        <div class="file-info">
          <h4 class="file-name">{{ file.name }}</h4>
          <div class="file-meta">
            <span class="file-collection">{{ file.collection }}</span>
            <div class="file-date-size">
               <span class="file-size" v-if="file.sizeBytes !== undefined">{{ formatBytes(file.sizeBytes) }}</span>
               <span class="file-date">{{ file.date }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { Document, View } from '@element-plus/icons-vue'
import { formatBytes } from '@/composables/useKnowledgeBase'

defineProps<{
  files: any[]
}>()

defineEmits<{
  (e: 'preview-file', file: any): void
}>()
</script>

<style lang="less" scoped>
@import '../less/variables.less';

// 区块通用样式
.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: @spacing-md;
  
  .section-title {
    font-size: @font-size-lg;
    font-weight: 600;
    color: @text-primary;
    margin: 0;
  }
}

// 最近文件区域
.recent-section {
  padding: @spacing-lg @spacing-xl;
}

.files-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: @spacing-md;
}

.file-card {
  background: @bg-card;
  border-radius: @border-radius-lg;
  overflow: hidden;
  cursor: pointer;
  transition: all @transition-normal;
  box-shadow: @shadow-card;
  position: relative;
  border: 1px solid rgba(0, 0, 0, 0.04);
  
  // 顶部装饰条
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    border-radius: @border-radius-lg @border-radius-lg 0 0;
    opacity: 0.9;
    transition: opacity @transition-normal;
    z-index: 2;
  }
  
  &:hover {
    transform: translateY(-6px);
    box-shadow: @shadow-lg;
    border-color: rgba(0, 0, 0, 0.08);
    
    &::before {
      opacity: 1;
    }
    
    .file-hover-overlay {
      opacity: 1;
    }
    
    .file-type-icon {
      transform: scale(1.1) rotate(3deg);
    }
  }
  
  // 不同类型的卡片顶部渐变条
  &.file-card--pdf {
    &::before {
      background: linear-gradient(90deg, #ff6b6b 0%, #ffa8a8 50%, transparent 100%);
    }
  }
  
  &.file-card--doc {
    &::before {
      background: linear-gradient(90deg, #4dabf7 0%, #91d5ff 50%, transparent 100%);
    }
  }
  
  &.file-card--txt {
    &::before {
      background: linear-gradient(90deg, #69db7c 0%, #b2f2bb 50%, transparent 100%);
    }
  }
  
  .file-preview {
    height: 140px;
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
    overflow: hidden;
    
    // 装饰性点阵背景
    &::after {
      content: '';
      position: absolute;
      inset: 0;
      opacity: 0.4;
      pointer-events: none;
    }
    
    // 根据文件类型显示不同背景 - 使用更柔和的渐变
    &.pdf {
      background: linear-gradient(145deg, #fff8f8 0%, #ffefef 50%, #fff5f5 100%);
      
      &::after {
        background-image: radial-gradient(circle at 2px 2px, rgba(255, 107, 107, 0.15) 1px, transparent 1px);
        background-size: 20px 20px;
      }
    }
    
    &.doc {
      background: linear-gradient(145deg, #f8fbff 0%, #eff6ff 50%, #f5faff 100%);
      
      &::after {
        background-image: radial-gradient(circle at 2px 2px, rgba(77, 171, 247, 0.15) 1px, transparent 1px);
        background-size: 20px 20px;
      }
    }
    
    &.txt {
      background: linear-gradient(145deg, #f8fff8 0%, #effff0 50%, #f5fff5 100%);
      
      &::after {
        background-image: radial-gradient(circle at 2px 2px, rgba(105, 219, 124, 0.15) 1px, transparent 1px);
        background-size: 20px 20px;
      }
    }
    
    // 文件类型角标 - 更精致的设计
    .file-type-badge {
      position: absolute;
      top: @spacing-sm;
      right: @spacing-sm;
      padding: 3px 10px;
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.8px;
      border-radius: @border-radius-md;
      backdrop-filter: blur(8px);
      border: 1px solid rgba(255, 255, 255, 0.2);
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
      background: linear-gradient(135deg, rgba(0, 0, 0, 0.65) 0%, rgba(0, 0, 0, 0.5) 100%);
      color: white;
    }
    
    // 文件图标 - 3D效果增强
    .file-type-icon {
      width: 64px;
      height: 64px;
      border-radius: @border-radius-lg;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all @transition-slow;
      position: relative;
      z-index: 1;
      
      // 添加光泽效果
      &::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 50%;
        background: linear-gradient(180deg, rgba(255, 255, 255, 0.3) 0%, transparent 100%);
        border-radius: @border-radius-lg @border-radius-lg 0 0;
        pointer-events: none;
      }
      
      &.pdf {
        background: linear-gradient(145deg, #ff7875 0%, #ff4d4f 100%);
        color: white;
        box-shadow: 0 6px 16px rgba(255, 77, 79, 0.35);
      }
      
      &.doc {
        background: linear-gradient(145deg, #69c0ff 0%, #1890ff 100%);
        color: white;
        box-shadow: 0 6px 16px rgba(24, 144, 255, 0.35);
      }
      
      &.txt {
        background: linear-gradient(145deg, #95de64 0%, #52c41a 100%);
        color: white;
        box-shadow: 0 6px 16px rgba(82, 196, 26, 0.35);
      }
    }
    
    // 悬浮遮罩 - 更平滑的动画
    .file-hover-overlay {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: linear-gradient(180deg, rgba(0, 0, 0, 0.3) 0%, rgba(0, 0, 0, 0.6) 100%);
      backdrop-filter: blur(2px);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: @spacing-xs;
      opacity: 0;
      transition: opacity @transition-slow;
      color: white;
      
      .el-icon {
        font-size: 28px;
        filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.3));
      }
      
      span {
        font-size: @font-size-sm;
        font-weight: 500;
        text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
      }
    }
  }
  
  .file-info {
    padding: @spacing-md;
    position: relative;
    z-index: 1;
    background: @bg-card;
    
    .file-name {
      font-size: @font-size-md;
      font-weight: 600;
      color: @text-primary;
      margin: 0 0 @spacing-xs;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      line-height: 1.4;
    }
    
    .file-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: @font-size-sm;
      color: @text-secondary;
      
      .file-collection {
        color: @primary-color;
        font-weight: 500;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 50%;
      }
      
      .file-date-size {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 6px;
        
        .file-date {
          color: @text-tertiary;
          font-size: @font-size-xs;
        }
        
        .file-size {
          color: @text-secondary;
          font-size: @font-size-xs;
          font-weight: 500;
        }
      }
    }
  }
}

</style>
