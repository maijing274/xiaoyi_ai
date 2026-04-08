<template>
  <el-dialog 
    v-model="visible" 
    title="" 
    width="800px"
    class="scope-dialog"
    :show-close="false"
    align-center
  >
    <div class="scope-dialog-content">
      <!-- 头部 -->
      <div class="scope-dialog-header">
        <div class="header-content">
          <div class="header-icon">
            <el-icon><FolderOpened /></el-icon>
          </div>
          <div class="header-text">
            <h3>选择知识范围</h3>
            <p>选择合集进行智能检索，或展开合集选择具体文档进行全文理解</p>
          </div>
        </div>
        <el-button class="close-btn" circle @click="$emit('update:visible', false)">
          <el-icon><Close /></el-icon>
        </el-button>
      </div>

      <!-- 内容区域 -->
      <div class="scope-body">
        <div class="section-header">
          <div class="section-title">
            <el-icon><Collection /></el-icon>
            <span>所有合集</span>
            <el-tag type="info" round size="small">{{ collections.length }}</el-tag>
          </div>
          <el-button text size="small" type="primary" @click="selectAllCollections">
            <el-icon><Check /></el-icon> 全选合集
          </el-button>
        </div>
        
        <!-- 树状合集列表 -->
        <div class="collection-tree">
          <div v-for="col in collections" :key="col.id" class="tree-node">
            <!-- 合集行 -->
            <div 
              class="tree-item collection-item"
              :class="{ selected: isScopeSelected(col.id) }"
            >
              <div class="tree-item-left" @click="toggleScope({ id: col.id, name: col.name, isCollection: true })">
                <div class="item-checkbox">
                  <el-icon v-if="isScopeSelected(col.id)" class="checked"><Check /></el-icon>
                </div>
                <div class="item-icon collection-icon">
                  <el-icon><Folder /></el-icon>
                </div>
                <div class="item-info">
                  <span class="item-name">{{ col.name }}</span>
                  <span class="item-meta">{{ col.documentCount || col.fileCount || 0 }} 个文档</span>
                </div>
              </div>
              
              <div class="tree-item-middle" @click="toggleScope({ id: col.id, name: col.name, isCollection: true })">
                <span class="row-hint-text" v-if="!isScopeSelected(col.id)">
                  点击勾选：整库片段检索
                </span>
                <span class="row-hint-text active" v-else>
                  已开启整库智能检索
                </span>
              </div>
              <div class="tree-item-right">
                <el-tag v-if="isScopeSelected(col.id)" size="small" type="primary" effect="plain">
                  智能检索
                </el-tag>
                <el-button 
                  text size="small" 
                  :type="expandedCollections[col.id] ? 'primary' : 'default'"
                  @click.stop="toggleExpand(col)"
                >
                  <el-icon :class="{ 'is-rotated': expandedCollections[col.id] }"><ArrowRight /></el-icon>
                  {{ expandedCollections[col.id] ? '收起' : '展开文档' }}
                </el-button>
              </div>
            </div>

            <!-- 展开的文档子项 -->
            <transition name="expand">
              <div v-if="expandedCollections[col.id]" class="tree-children">
                <!-- 加载中 -->
                <div v-if="loadingCollections[col.id]" class="children-loading">
                  <el-icon class="is-loading"><Loading /></el-icon>
                  <span>加载文档中...</span>
                </div>
                <!-- 空状态 -->
                <div v-else-if="!collectionDocsMap[col.id] || collectionDocsMap[col.id].length === 0" class="children-empty">
                  <span>暂无已完成的文档</span>
                </div>
                <!-- 文档列表 -->
                <template v-else>
                  <!-- 全文模式提示 -->
                  <div class="fulltext-hint">
                    <el-icon><InfoFilled /></el-icon>
                    <span>选择具体文档将启用<strong>全文理解模式</strong>，AI 会阅读整篇文档后回答</span>
                  </div>
                  <div 
                    v-for="doc in collectionDocsMap[col.id]" 
                    :key="doc.id"
                    class="tree-item document-item"
                    :class="{ selected: isScopeSelected(doc.id) }"
                    @click="toggleScope({ id: doc.id, datasetId: col.id, name: doc.name, isCollection: false })"
                  >
                    <div class="tree-item-left">
                      <div class="item-checkbox">
                        <el-icon v-if="isScopeSelected(doc.id)" class="checked"><Check /></el-icon>
                      </div>
                      <div class="item-icon doc-icon">
                        <el-icon><Document /></el-icon>
                      </div>
                      <div class="item-info">
                        <span class="item-name" :title="doc.name">{{ doc.name }}</span>
                        <span class="item-meta">{{ doc.word_count ? `${doc.word_count} 字` : '未知字数' }}</span>
                      </div>
                    </div>
                    <div class="tree-item-right">
                      <el-tag v-if="isScopeSelected(doc.id)" size="small" type="success" effect="plain">
                        📄 全文模式
                      </el-tag>
                    </div>
                  </div>
                </template>
              </div>
            </transition>
          </div>
        </div>
      </div>

      <!-- 已选项显示 -->
      <div v-if="localSelectedScope.length > 0" class="selected-summary">
        <div class="summary-left">
          <span class="summary-label">已选 {{ selectedCollectionCount }} 个合集, {{ selectedDocCount }} 个文档:</span>
          <div class="summary-tags">
            <transition-group name="list">
              <el-tag 
                v-for="item in localSelectedScope.slice(0, 5)" 
                :key="item.id"
                size="default"
                effect="light"
                closable
                :type="item.isCollection ? 'primary' : 'success'"
                @close="removeFromScope(item)"
              >
                <el-icon style="margin-right: 4px"><component :is="item.isCollection ? 'Folder' : 'Document'" /></el-icon>
                {{ item.name }}
              </el-tag>
            </transition-group>
            <el-tag v-if="localSelectedScope.length > 5" size="default" type="info" effect="plain">
              +{{ localSelectedScope.length - 5 }}
            </el-tag>
          </div>
        </div>
        <el-button text type="danger" size="small" @click="clearScope">清空</el-button>
      </div>
    </div>

    <template #footer>
      <div class="scope-dialog-footer">
        <el-button size="large" @click="$emit('update:visible', false)">取消</el-button>
        <el-button size="large" type="primary" @click="confirmSelection">
          <el-icon><Check /></el-icon>
          确认选择
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, reactive } from 'vue'
import { FolderOpened, Close, Folder, Document, Check, Collection, ArrowRight, Loading, InfoFilled } from '@element-plus/icons-vue'
import { documentApi } from '@/api/dify'
import { ElMessage } from 'element-plus'

const props = defineProps<{
  visible: boolean
  collections: any[]
  selectedScope: any[]
}>()

const emit = defineEmits<{
  (e: 'update:visible', visible: boolean): void
  (e: 'update:selectedScope', scope: any[]): void
}>()

const visible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val)
})

const localSelectedScope = computed({
  get: () => props.selectedScope,
  set: (val) => emit('update:selectedScope', val)
})

const selectedCollectionCount = computed(() => localSelectedScope.value.filter(s => s.isCollection).length)
const selectedDocCount = computed(() => localSelectedScope.value.filter(s => !s.isCollection).length)

const isScopeSelected = (id: string | number) => {
  return localSelectedScope.value.some(s => s.id === id)
}

// 展开/收起状态
const expandedCollections = reactive<Record<string, boolean>>({})
const loadingCollections = reactive<Record<string, boolean>>({})
const collectionDocsMap = reactive<Record<string, any[]>>({})

const toggleExpand = async (col: any) => {
  const colId = col.id
  if (expandedCollections[colId]) {
    expandedCollections[colId] = false
    return
  }
  
  expandedCollections[colId] = true
  
  // 如果尚未加载过文档列表，则请求
  if (!collectionDocsMap[colId]) {
    loadingCollections[colId] = true
    try {
      const res = await documentApi.list(colId, 1, 100)
      collectionDocsMap[colId] = res.data.filter((d: any) => d.indexing_status === 'completed')
    } catch (err) {
      console.error('获取文档失败', err)
      ElMessage.error('加载文档列表失败')
      collectionDocsMap[colId] = []
    } finally {
      loadingCollections[colId] = false
    }
  }
}

const toggleScope = (item: any) => {
  const list = [...localSelectedScope.value]
  const index = list.findIndex(s => s.id === item.id)
  if (index > -1) {
    list.splice(index, 1)
  } else {
    list.push(item)
  }
  emit('update:selectedScope', list)
}

const removeFromScope = (item: any) => {
  const list = [...localSelectedScope.value]
  const index = list.findIndex(s => s.id === item.id)
  if (index > -1) {
    list.splice(index, 1)
    emit('update:selectedScope', list)
  }
}

const clearScope = () => {
  emit('update:selectedScope', [])
}

const selectAllCollections = () => {
  const list = [...localSelectedScope.value]
  props.collections.forEach(col => {
    if (!list.some(s => s.id === col.id)) {
      list.push({ id: col.id, name: col.name, isCollection: true })
    }
  })
  emit('update:selectedScope', list)
}

const confirmSelection = () => {
  emit('update:visible', false)
}
</script>

<style lang="less" scoped>
@import '../less/variables.less';

.scope-dialog {
  :deep(.el-dialog) {
    border-radius: 16px;
    overflow: hidden;
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.1);
  }
  
  :deep(.el-dialog__header) {
    display: none;
  }
  
  :deep(.el-dialog__body) {
    padding: 0;
  }
  
  :deep(.el-dialog__footer) {
    padding: @spacing-md @spacing-xl @spacing-lg;
    background: #fff;
    border-top: 1px solid @border-color-light;
  }
}

.scope-dialog-content {
  background: #fff;

  .scope-dialog-header {
    position: relative;
    padding: @spacing-lg @spacing-xl;
    background: linear-gradient(135deg, rgba(24, 144, 255, 0.06) 0%, rgba(24, 144, 255, 0.01) 100%);
    border-bottom: 1px solid @border-color-light;
    
    .header-content {
      display: flex;
      align-items: center;
      gap: @spacing-md;

      .header-icon {
        width: 56px;
        height: 56px;
        border-radius: 16px;
        background: linear-gradient(135deg, @primary-color 0%, lighten(@primary-color, 10%) 100%);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        box-shadow: 0 8px 20px rgba(24, 144, 255, 0.25);
        color: white;
        font-size: 28px;
        position: relative;
        overflow: hidden;
        &::after {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0; bottom: 0;
          background: linear-gradient(135deg, rgba(255,255,255,0.2) 0%, transparent 100%);
        }
      }
      
      .header-text {
        h3 {
          margin: 0 0 6px;
          font-size: 20px;
          font-weight: 600;
          color: @text-primary;
        }
        p {
          margin: 0;
          font-size: 14px;
          color: @text-secondary;
        }
      }
    }
    
    .close-btn {
      position: absolute;
      top: @spacing-md;
      right: @spacing-md;
      border: none;
      background: transparent;
      font-size: 18px;
      color: @text-tertiary;
      transition: all @transition-fast;
      &:hover {
        background: rgba(0, 0, 0, 0.05);
        color: @text-primary;
        transform: rotate(90deg);
      }
    }
  }
  
  .scope-body {
    padding: @spacing-lg @spacing-xl;
    min-height: 350px;
    max-height: 500px;
    overflow-y: auto;
    
    &::-webkit-scrollbar { width: 6px; }
    &::-webkit-scrollbar-thumb {
      background: rgba(0, 0, 0, 0.1);
      border-radius: 3px;
      &:hover { background: rgba(0, 0, 0, 0.2); }
    }

    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: @spacing-md;
      
      .section-title {
        display: flex;
        align-items: center;
        gap: @spacing-sm;
        font-size: 16px;
        font-weight: 600;
        color: @text-primary;
        .el-icon {
          font-size: 20px;
          color: @primary-color;
        }
      }
    }
  }

  // ========== 树状列表 ==========
  .collection-tree {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .tree-node {
    border: 1px solid @border-color;
    border-radius: 12px;
    overflow: hidden;
    transition: border-color 0.2s;
    
    &:hover {
      border-color: @primary-color-light;
    }
  }

  .tree-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    cursor: pointer;
    transition: background 0.15s;

    &:hover {
      background: rgba(24, 144, 255, 0.03);
    }

    .tree-item-left {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 200px; // 固定宽度让中间提示有空间
      flex-shrink: 0;
    }
    
    .tree-item-middle {
      flex: 1;
      display: flex;
      align-items: center;
      padding: 0 20px;
      opacity: 0.4;
      transition: opacity 0.2s;
      min-width: 0;
      
      .row-hint-text {
        font-size: 13px;
        color: @text-tertiary;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        
        &.active {
          color: @primary-color;
          font-weight: 500;
        }
      }
    }
    
    &:hover .tree-item-middle {
      opacity: 1;
    }

    .tree-item-right {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }

    .item-checkbox {
      width: 20px;
      height: 20px;
      border-radius: 4px;
      border: 2px solid #d9d9d9;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      transition: all 0.15s;
      font-size: 12px;
    }

    &.selected .item-checkbox {
      background: @primary-color;
      border-color: @primary-color;
      .checked { color: white; }
    }

    .item-icon {
      width: 36px;
      height: 36px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      font-size: 18px;
      
      &.collection-icon {
        background: #f0f7ff;
        color: @primary-color;
      }
      &.doc-icon {
        background: #f0f9eb;
        color: #67c23a;
        width: 30px;
        height: 30px;
        font-size: 15px;
      }
    }

    .item-info {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;

      .item-name {
        font-size: 14px;
        font-weight: 500;
        color: @text-primary;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .item-meta {
        font-size: 12px;
        color: @text-tertiary;
      }
    }

    // 展开按钮箭头旋转
    .is-rotated {
      transform: rotate(90deg);
      transition: transform 0.2s;
    }
  }

  // 合集选中时特殊样式
  .collection-item.selected {
    background: rgba(24, 144, 255, 0.04);
    .item-icon.collection-icon {
      background: @primary-color;
      color: white;
    }
  }

  // 文件选中时特殊样式
  .document-item {
    padding: 8px 16px 8px 48px; // 缩进表示层级
    border-top: 1px solid rgba(0,0,0,0.04);

    &.selected {
      background: rgba(103, 194, 58, 0.06);
      .item-checkbox {
        background: #67c23a;
        border-color: #67c23a;
      }
      .item-icon.doc-icon {
        background: #67c23a;
        color: white;
      }
    }
  }

  // 子项容器
  .tree-children {
    border-top: 1px solid rgba(0, 0, 0, 0.06);
    background: #fafbfc;
  }

  .children-loading, .children-empty {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 16px;
    color: @text-tertiary;
    font-size: 13px;
  }

  // 全文模式提示条
  .fulltext-hint {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 8px 16px 8px 48px;
    font-size: 12px;
    color: #e6a23c;
    background: rgba(230, 162, 60, 0.06);
    border-bottom: 1px solid rgba(230, 162, 60, 0.1);
    
    .el-icon { font-size: 14px; flex-shrink: 0; }
    strong { color: #e6a23c; }
  }

  // 展开/收起动画
  .expand-enter-active,
  .expand-leave-active {
    transition: all 0.25s ease;
    max-height: 600px;
    overflow: hidden;
  }
  .expand-enter-from,
  .expand-leave-to {
    max-height: 0;
    opacity: 0;
  }
  
  .selected-summary {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: @spacing-md @spacing-xl;
    background: #fafafa;
    border-top: 1px solid @border-color-light;
    
    .summary-left {
      display: flex;
      align-items: center;
      gap: @spacing-md;
      flex: 1;
      overflow: hidden;
      
      .summary-label {
        font-size: 14px;
        color: @text-secondary;
        font-weight: 500;
        white-space: nowrap;
      }
      
      .summary-tags {
        display: flex;
        flex-wrap: nowrap;
        gap: 8px;
        overflow-x: auto;
        padding-bottom: 2px;
        &::-webkit-scrollbar { height: 0; }
      }
    }
  }
}

.scope-dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: @spacing-md;
  
  .el-button {
    padding: 0 24px;
    min-width: 88px;
    border-radius: 8px;
    font-weight: 500;
  }
}

// 标签动画
.list-enter-active,
.list-leave-active {
  transition: all 0.3s ease;
}
.list-enter-from,
.list-leave-to {
  opacity: 0;
  transform: translateX(-10px);
}
</style>
