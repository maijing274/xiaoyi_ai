<template>
  <transition name="fade">
    <div v-if="visible" class="chat-mask" @click="$emit('update:visible', false)"></div>
  </transition>

  <transition name="slide-right">
    <div v-if="visible" class="chat-panel">
      <!-- 对话头部 -->
      <div class="chat-panel-header">
        <div class="chat-title">
          <el-icon class="chat-icon"><ChatDotRound /></el-icon>
          <span>AI 知识问答</span>
        </div>
        <div class="header-actions">
          <el-button text class="new-chat-btn" @click="startNewConversation">
            <el-icon><Plus /></el-icon>
            新对话
          </el-button>
          <el-button class="close-chat-btn" circle text @click="$emit('update:visible', false)">
            <el-icon><Close /></el-icon>
          </el-button>
        </div>
      </div>
      
      <!-- 历史对话抽屉 -->
      <transition name="history-slide">
        <div v-if="showHistory" class="history-drawer">
          <div class="history-header">
            <span class="history-title">历史对话</span>
            <el-button text circle @click="showHistory = false">
              <el-icon><Close /></el-icon>
            </el-button>
          </div>
          
          <div v-if="historyLoading" class="history-loading">
            <el-icon class="loading-spin"><Loading /></el-icon>
            <span>加载中...</span>
          </div>
          
          <div v-else-if="conversations.length === 0" class="history-empty">
            <el-icon size="32"><ChatDotRound /></el-icon>
            <span>暂无历史对话</span>
          </div>
          
          <div v-else class="history-list">
            <div 
              v-for="conv in conversations" 
              :key="conv.id" 
              class="history-item"
              :class="{ active: conversationId === conv.id }"
              @click="loadConversation(conv.id)"
            >
              <div class="history-item-content">
                <div class="history-item-name">{{ conv.name || '未命名对话' }}</div>
                <div class="history-item-time">{{ formatTime(conv.updated_at || conv.created_at) }}</div>
              </div>
              <el-button 
                class="history-delete-btn" 
                circle text size="small"
                @click.stop="deleteConversation(conv.id)"
              >
                <el-icon><Delete /></el-icon>
              </el-button>
            </div>
            
            <div v-if="hasMoreConversations" class="history-load-more" @click="loadMoreConversations">
              加载更多
            </div>
          </div>
        </div>
      </transition>
      
      <!-- 消息列表 -->
      <div class="chat-messages" ref="chatMessagesRef">
        <!-- 加载历史消息中 -->
        <div v-if="messagesLoading" class="messages-loading">
          <el-icon class="loading-spin"><Loading /></el-icon>
          <span>加载对话记录...</span>
        </div>
        
        <!-- 欢迎消息 -->
        <div v-else-if="messages.length === 0" class="welcome-message">
          <div class="welcome-icon">
            <el-icon size="48"><MagicStick /></el-icon>
          </div>
          <h3>Hi，我是你的 AI 知识助手</h3>
          <p>我可以帮你分析和解读知识库中的内容，快来试试吧！</p>
          <div class="quick-questions">
            <div class="quick-question" @click="askQuickQuestion('总结一下这些文档的主要内容')">
              <el-icon><Document /></el-icon>
              总结文档内容
            </div>
            <div class="quick-question" @click="askQuickQuestion('有什么关键信息需要注意？')">
              <el-icon><Warning /></el-icon>
              关键信息提取
            </div>
            <div class="quick-question" @click="askQuickQuestion('帮我对比分析一下')">
              <el-icon><DataAnalysis /></el-icon>
              对比分析
            </div>
          </div>
        </div>
        
        <!-- 消息列表 -->
        <template v-else v-for="(msg, index) in messages" :key="index">
          <!-- 用户消息 -->
          <div v-if="msg.role === 'user'" class="message user-message">
            <div class="message-content">
              <div class="message-bubble">{{ msg.content }}</div>
              <span class="message-time">{{ msg.time }}</span>
            </div>
            <div class="message-avatar user-avatar">
              <el-icon><User /></el-icon>
            </div>
          </div>
          
          <!-- AI 消息 -->
          <div v-else class="message ai-message">
            <div class="message-avatar ai-avatar">
              <el-icon><MagicStick /></el-icon>
            </div>
            <div class="message-content">
              <div class="message-bubble">
                <!-- 思考中状态 -->
                <div v-if="msg.isThinking" class="thinking-indicator">
                  <div class="thinking-dots">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                  <span class="thinking-text">思考中...</span>
                </div>
                
                <!-- 可折叠的思考区域 -->
                <div v-if="msg.thinkContent && !msg.isThinking" class="think-section">
                  <el-collapse>
                    <el-collapse-item name="think">
                      <template #title>
                        <div class="think-title">
                          <el-icon><MagicStick /></el-icon>
                          <span>思考过程</span>
                        </div>
                      </template>
                      <div class="think-content markdown-body" v-html="renderMarkdown(msg.thinkContent)"></div>
                    </el-collapse-item>
                  </el-collapse>
                </div>
                
                <!-- 主回答内容 -->
                <div v-if="!msg.isThinking && msg.displayContent" class="ai-text markdown-body" v-html="renderMarkdown(msg.displayContent)"></div>
                
                <!-- 思考中但还没有主内容时显示思考进度 -->
                <div v-if="!msg.isThinking && !msg.displayContent && msg.thinkContent" class="thinking-progress">
                  <el-icon class="loading-icon"><Loading /></el-icon>
                  <span>正在整理回答...</span>
                </div>
                
                <!-- 来源引用 -->
                <div v-if="msg.sources && msg.sources.length > 0" class="message-sources">
                  <div class="sources-title">
                    <el-icon><Link /></el-icon>
                    参考来源
                  </div>
                  <div class="sources-list">
                    <el-tooltip 
                      v-for="(source, idx) in msg.sources" 
                      :key="source.segmentId || idx"
                      :content="source.content ? source.content.substring(0, 200) + (source.content.length > 200 ? '...' : '') : '无内容'"
                      placement="top"
                      :show-after="300"
                    >
                      <el-tag 
                        size="small"
                        effect="plain"
                        class="source-tag"
                        @click="$emit('preview-file', source)"
                      >
                        <el-icon><Document /></el-icon>
                        {{ source.displayName || source.name }}
                      </el-tag>
                    </el-tooltip>
                  </div>
                </div>
              </div>
              <div class="message-actions" v-if="!msg.isThinking && msg.displayContent">
                <el-tooltip content="复制" placement="top">
                  <el-button text size="small" class="action-btn" @click="copyMessage(msg)">
                    <el-icon><CopyDocument /></el-icon>
                  </el-button>
                </el-tooltip>
                <el-tooltip content="重新生成" placement="top" v-if="index === messages.length - 1 && !isAITyping">
                  <el-button text size="small" class="action-btn" @click="regenerateMessage">
                    <el-icon><RefreshRight /></el-icon>
                  </el-button>
                </el-tooltip>
              </div>
              <span class="message-time">{{ msg.time }}</span>
            </div>
          </div>
        </template>
      </div>
    </div>
  </transition>

  <!-- 底部问答输入框 -->
  <footer class="chat-footer" :class="{ expanded: visible }">
    <div class="chat-input-container">
      <!-- 输入引导提示（未选择知识范围时显示） -->
      <div v-if="selectedScope.length === 0 && !visible" class="input-guidance">
        <div class="guidance-icon">
          <el-icon><MagicStick /></el-icon>
        </div>
        <div class="guidance-content">
          <span class="guidance-text">选择知识范围可让 AI 更精准地回答您的问题</span>
          <div class="guidance-actions">
            <el-button size="small" @click="$emit('open-scope-selector')">
              <el-icon><FolderOpened /></el-icon>
              选择范围
            </el-button>
            <el-button size="small" type="primary" text @click="$emit('select-all-collections')">
              快速全选合集
            </el-button>
          </div>
        </div>
      </div>
      
      <!-- 已选知识范围显示 -->
      <div v-if="selectedScope.length > 0" class="selected-scope">
        <span class="scope-label">基于以下内容提问:</span>
        <div class="scope-tags">
          <el-tag 
            v-for="item in selectedScope" 
            :key="item.id"
            closable
            size="small"
            :type="item.isCollection ? 'primary' : 'info'"
            @close="$emit('remove-from-scope', item)"
          >
            <el-icon v-if="item.isCollection"><Folder /></el-icon>
            <el-icon v-else><Document /></el-icon>
            {{ item.name }}
          </el-tag>
        </div>
        <el-button text size="small" @click="$emit('clear-scope')">清空</el-button>
      </div>
      
      <div class="chat-input-wrapper">
        <el-input
          v-model="chatInput"
          type="textarea"
          :rows="1"
          :placeholder="scopePlaceholder"
          class="chat-input"
          @keydown.enter.prevent="sendQuestion"
          @focus="$emit('update:visible', true)"
        />
        <div class="chat-controls">
          <div class="control-left">
            <!-- 知识范围选择按钮 -->
            <el-button 
              class="kb-select-btn" 
              :class="{ active: selectedScope.length > 0 }"
              @click="$emit('open-scope-selector')"
            >
              <el-icon><FolderOpened /></el-icon>
              {{ selectedScope.length > 0 ? `已选 ${selectedScope.length} 项` : '选择知识范围' }}
              <el-icon class="arrow"><ArrowDown /></el-icon>
            </el-button>
          </div>
          <div class="control-right">
            <el-tooltip content="清空对话" placement="top">
              <el-button circle class="icon-btn" @click="clearMessages" :disabled="messages.length === 0">
                <el-icon><Delete /></el-icon>
              </el-button>
            </el-tooltip>
            <el-tooltip content="历史记录" placement="top">
              <el-button circle class="icon-btn" :class="{ active: showHistory }" @click="toggleHistory">
                <el-icon><Clock /></el-icon>
              </el-button>
            </el-tooltip>
            <el-tooltip content="设置" placement="top">
              <el-button circle class="icon-btn">
                <el-icon><Setting /></el-icon>
              </el-button>
            </el-tooltip>
            <el-button 
              v-if="isAITyping"
              type="danger" 
              circle 
              class="send-btn stop-btn"
              @click="stopGenerating"
            >
              <el-icon><VideoPause /></el-icon>
            </el-button>
            <el-button 
              v-else
              type="primary" 
              circle 
              class="send-btn"
              :disabled="!chatInput.trim()"
              @click="sendQuestion"
            >
              <el-icon><Top /></el-icon>
            </el-button>
          </div>
        </div>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ChatDotRound, Close, MagicStick, Document, Warning, DataAnalysis, User, Link, FolderOpened, Folder, Delete, Clock, Setting, Top, ArrowDown, Loading, Plus, CopyDocument, RefreshRight, VideoPause } from '@element-plus/icons-vue'
import { retrieveApi, chatApi, segmentApi } from '@/api/dify'
import type { ConversationItem } from '@/api/dify'
import { useAuth } from '@/composables/useAuth'
import MarkdownIt from 'markdown-it'

const md = new MarkdownIt({
  html: true,
  linkify: true,
  breaks: true,
  typographer: true
})

const renderMarkdown = (content: string) => {
  if (!content) return ''
  return md.render(content)
}

const props = defineProps<{
  visible: boolean
  selectedScope: any[]
  recentFiles: any[]
}>()

const emit = defineEmits<{
  (e: 'update:visible', visible: boolean): void
  (e: 'open-scope-selector'): void
  (e: 'select-all-collections'): void
  (e: 'remove-from-scope', item: any): void
  (e: 'clear-scope'): void
  (e: 'preview-file', file: any): void
}>()

// 对话系统
interface MessageType {
  role: 'user' | 'assistant'
  content: string
  displayContent?: string
  thinkContent?: string  // 思考内容（可折叠显示）
  time: string
  isThinking?: boolean
  sources?: any[]
}

const chatMessagesRef = ref<HTMLElement | null>(null)
const messages = ref<MessageType[]>([])
const isAITyping = ref(false)
const chatInput = ref('')
const currentTaskId = ref('')
const lastUserQuestion = ref('')

const scopePlaceholder = computed(() => {
  if (props.selectedScope.length === 0) {
    return '基于知识库提问'
  }
  const names = props.selectedScope.map(s => s.name).slice(0, 2).join('、')
  const more = props.selectedScope.length > 2 ? ` 等${props.selectedScope.length}项` : ''
  return `基于 ${names}${more} 提问`
})

// 获取当前时间
const getCurrentTime = () => {
  const now = new Date()
  const h = now.getHours()
  const m = now.getMinutes()
  return `${h < 10 ? '0' + h : h}:${m < 10 ? '0' + m : m}`
}

// 滚动到底部
const scrollToBottom = () => {
  nextTick(() => {
    if (chatMessagesRef.value) {
      chatMessagesRef.value.scrollTop = chatMessagesRef.value.scrollHeight
    }
  })
}

// Markdown 格式化函数
const formatMarkdown = (text: string): string => {
  if (!text) return ''
  let result = text
  // 转换 **text** 为 <strong>text</strong>
  result = result.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  // 转换 *text* 为 <em>text</em>
  result = result.replace(/\*(.+?)\*/g, '<em>$1</em>')
  // 转换换行为 <br>
  result = result.replace(/\n/g, '<br>')
  return result
}

// 解析 think 标签内容
const parseThinkContent = (text: string): { thinkContent: string; mainContent: string } => {
  const thinkMatch = text.match(/<think>([\s\S]*?)<\/think>/i)
  if (thinkMatch) {
    // 有完整的 think 标签
    const thinkContent = thinkMatch[1].trim()
    const mainContent = text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim()
    return { thinkContent, mainContent }
  }
  // 检查是否有未闭合的 think 标签（流式输出中）
  if (/<think>/i.test(text) && !/<\/think>/i.test(text)) {
    // think 还在输出中，暂时不显示主内容
    const thinkContent = text.replace(/<think>/gi, '').trim()
    return { thinkContent, mainContent: '' }
  }
  return { thinkContent: '', mainContent: text }
}

// 快速提问
const askQuickQuestion = (question: string) => {
  chatInput.value = question
  sendQuestion()
}

// 清空消息 / 新建对话
const clearMessages = () => {
  ElMessageBox.confirm('确定要清空当前对话并开始新对话吗？', '新建对话', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(() => {
    startNewConversation()
  }).catch(() => {})
}

// ============ 历史对话相关 ============
const showHistory = ref(false)
const historyLoading = ref(false)
const messagesLoading = ref(false)
const conversations = ref<ConversationItem[]>([])
const hasMoreConversations = ref(false)
const lastConversationId = ref<string>('')

// 时间格式化
const formatTime = (timestamp: number) => {
  const date = new Date(timestamp * 1000)
  const now = new Date()
  const isToday = date.toDateString() === now.toDateString()
  const yesterday = new Date(now)
  yesterday.setDate(yesterday.getDate() - 1)
  const isYesterday = date.toDateString() === yesterday.toDateString()
  
  const h = String(date.getHours() < 10 ? '0' + date.getHours() : date.getHours())
  const m = String(date.getMinutes() < 10 ? '0' + date.getMinutes() : date.getMinutes())
  
  if (isToday) return `今天 ${h}:${m}`
  if (isYesterday) return `昨天 ${h}:${m}`
  return `${date.getMonth() + 1}/${date.getDate()} ${h}:${m}`
}

// 切换历史面板
const toggleHistory = async () => {
  showHistory.value = !showHistory.value
  if (showHistory.value) {
    await fetchConversations()
  }
}

// 获取会话列表
const fetchConversations = async () => {
  const userId = currentUser.value?.username
  if (!userId) return
  
  historyLoading.value = true
  try {
    const res = await chatApi.getConversations(userId, undefined, 20)
    conversations.value = res.data || []
    hasMoreConversations.value = res.has_more
    lastConversationId.value = conversations.value.length > 0 
      ? conversations.value[conversations.value.length - 1].id 
      : ''
  } catch (err) {
    console.error('Failed to load conversations:', err)
    ElMessage.error('加载历史对话失败')
  } finally {
    historyLoading.value = false
  }
}

// 加载更多
const loadMoreConversations = async () => {
  const userId = currentUser.value?.username
  if (!userId || !lastConversationId.value) return
  
  try {
    const res = await chatApi.getConversations(userId, lastConversationId.value, 20)
    conversations.value.push(...(res.data || []))
    hasMoreConversations.value = res.has_more
    if (res.data?.length > 0) {
      lastConversationId.value = res.data[res.data.length - 1].id
    }
  } catch (err) {
    console.error('Failed to load more conversations:', err)
  }
}

// 加载指定会话的消息
const loadConversation = async (convId: string) => {
  const userId = currentUser.value?.username
  if (!userId) return
  
  showHistory.value = false
  messagesLoading.value = true
  conversationId.value = convId
  messages.value = []
  
  try {
    const res = await chatApi.getMessages(convId, userId, undefined, 100)
    // Dify 返回的消息是倒序的（最新在前），需要反转
    const historyMsgs = (res.data || []).reverse()
    
    const loadedMessages: MessageType[] = []
    for (const msg of historyMsgs) {
      // 用户消息
      loadedMessages.push({
        role: 'user',
        content: msg.query,
        time: formatTime(msg.created_at)
      })
      // AI 回答
      const { thinkContent, mainContent } = parseThinkContent(msg.answer)
      loadedMessages.push({
        role: 'assistant',
        content: msg.answer,
        displayContent: formatMarkdown(mainContent),
        thinkContent,
        time: formatTime(msg.created_at),
        sources: msg.retriever_resources?.map((r: any, idx: number) => ({
          id: r.document_id,
          name: r.document_name,
          displayName: `${r.document_name} · 片段${idx + 1}`,
          content: r.content,
          datasetName: r.dataset_name
        })) || []
      })
    }
    
    messages.value = loadedMessages
    scrollToBottom()
  } catch (err) {
    console.error('Failed to load messages:', err)
    ElMessage.error('加载对话记录失败')
    conversationId.value = ''
  } finally {
    messagesLoading.value = false
  }
}

// 新建对话
const startNewConversation = () => {
  messages.value = []
  conversationId.value = ''
  showHistory.value = false
  ElMessage.success('已创建新对话')
}

// 删除会话
const deleteConversation = async (convId: string) => {
  const userId = currentUser.value?.username
  if (!userId) return
  
  try {
    await ElMessageBox.confirm('确定要删除这条对话记录吗？', '删除对话', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning'
    })
  } catch {
    return
  }
  
  try {
    await chatApi.deleteConversation(convId, userId)
    conversations.value = conversations.value.filter(c => c.id !== convId)
    // 如果删除的是当前对话，重置
    if (conversationId.value === convId) {
      startNewConversation()
    }
    ElMessage.success('对话已删除')
  } catch (err) {
    console.error('Failed to delete conversation:', err)
    ElMessage.error('删除失败')
  }
}

// ============ 复制 / 重新生成 / 停止 ============

// 复制 AI 回复
const copyMessage = async (msg: MessageType) => {
  const text = msg.content || msg.displayContent || ''
  // 去掉 think 标签和 HTML
  const cleanText = text.replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/<[^>]+>/g, '').trim()
  try {
    await navigator.clipboard.writeText(cleanText)
    ElMessage.success('已复制到剪贴板')
  } catch {
    // fallback
    const textarea = document.createElement('textarea')
    textarea.value = cleanText
    document.body.appendChild(textarea)
    textarea.select()
    document.execCommand('copy')
    document.body.removeChild(textarea)
    ElMessage.success('已复制到剪贴板')
  }
}

// 重新生成最后一条回复
const regenerateMessage = () => {
  if (!lastUserQuestion.value || isAITyping.value) return
  // 移除最后一条 AI 消息
  if (messages.value.length > 0 && messages.value[messages.value.length - 1].role === 'assistant') {
    messages.value.pop()
  }
  // 移除最后一条用户消息
  if (messages.value.length > 0 && messages.value[messages.value.length - 1].role === 'user') {
    messages.value.pop()
  }
  // 重新发送
  chatInput.value = lastUserQuestion.value
  sendQuestion()
}

// 停止生成
const stopGenerating = async () => {
  if (!currentTaskId.value) {
    isAITyping.value = false
    return
  }
  const userId = currentUser.value?.username || 'anonymous'
  try {
    await chatApi.stop(currentTaskId.value, userId)
  } catch (err) {
    console.error('Failed to stop:', err)
  }
  isAITyping.value = false
  currentTaskId.value = ''
  // 确保最后一条 AI 消息不再显示 thinking
  const lastMsg = messages.value[messages.value.length - 1]
  if (lastMsg && lastMsg.role === 'assistant') {
    lastMsg.isThinking = false
    if (!lastMsg.displayContent && lastMsg.content) {
      const { thinkContent, mainContent } = parseThinkContent(lastMsg.content)
      lastMsg.thinkContent = thinkContent
      lastMsg.displayContent = formatMarkdown(mainContent) || '（生成已停止）'
    } else if (!lastMsg.displayContent) {
      lastMsg.displayContent = '（生成已停止）'
    }
  }
}

// 打字机效果
const typeWriterEffect = async (messageIndex: number, fullContent: string) => {
  const chars = fullContent.split('')
  let currentContent = ''
  
  for (let i = 0; i < chars.length; i++) {
    currentContent += chars[i]
    messages.value[messageIndex].displayContent = currentContent
    scrollToBottom()
    await new Promise(resolve => setTimeout(resolve, 20 + Math.random() * 30))
  }
  
  messages.value[messageIndex].displayContent = fullContent
}

// 获取用户信息
const { currentUser } = useAuth()
const conversationId = ref<string>('')

// 发送问题 - 集成 RAG 流程
const sendQuestion = async () => {
  if (!chatInput.value.trim() || isAITyping.value) return
  
  const question = chatInput.value.trim()
  lastUserQuestion.value = question
  chatInput.value = ''
  emit('update:visible', true)
  isAITyping.value = true
  currentTaskId.value = ''
  
  // 添加用户消息
  messages.value.push({
    role: 'user',
    content: question,
    time: getCurrentTime()
  })
  scrollToBottom()
  
  // 添加 AI 思考中消息
  const aiMessageIndex = messages.value.length
  messages.value.push({
    role: 'assistant',
    content: '',
    time: getCurrentTime(),
    isThinking: true
  })
  scrollToBottom()

  try {
    // 区分选中的范围：合集 vs 具体文档
    const collectionIds = props.selectedScope
      .filter(s => s.isCollection)
      .map(s => s.id as string)
      
    const documentItems = props.selectedScope
      .filter(s => !s.isCollection)
    
    let datasetContent = ''
    const sources: any[] = []
    
    // ==========================================
    // 模式 A：拉取具体文档的全文内容
    // ==========================================
    if (documentItems.length > 0) {
      for (let i = 0; i < documentItems.length; i++) {
        const doc = documentItems[i]
        try {
          messages.value[aiMessageIndex].thinkContent = `正在提取《${doc.name}》的全文内容...`
          
          let page = 1
          let hasMore = true
          let docContent = `[文档: ${doc.name}]\n`
          let totalTokens = 0
          
          while (hasMore) {
            const res = await segmentApi.list(doc.datasetId, doc.id, { page, limit: 100, status: 'completed' })
            
            for (const segment of res.data) {
              docContent += segment.content + '\n\n'
              totalTokens += segment.tokens || 0
              
              // ✨ 安全熔断：超过一定字数（预估 tokens）停止拉取，防止爆大模型上下文
              if (totalTokens > 20000) {
                docContent += '\n(因篇幅限制，后续内容已截断...)\n'
                hasMore = false
                break
              }
            }
            
            if (res.has_more !== undefined) {
              hasMore = res.has_more && hasMore
              page++
            } else {
              hasMore = false
            }
          }
          
          datasetContent += docContent + '\n---\n\n'
        } catch (e) {
          console.warn(`拉取全文失败: ${doc.name}`, e)
        }
      }
    }
    
    // ==========================================
    // 模式 B：合集的混合检索 (已有逻辑)
    // ==========================================
    if (collectionIds.length > 0) {
      messages.value[aiMessageIndex].thinkContent = `正在知识库中检索相关片段...`
      const allRecords: Array<{score: number, segment: any, datasetName: string, datasetId: string}> = []
      
      // 并行检索所有选中的知识库
      const searchPromises = collectionIds.map(async (datasetId) => {
        try {
          const response = await retrieveApi.search(datasetId, question, {
            top_k: 5,
            score_threshold: 0.3,
            score_threshold_enabled: true
          })
          const datasetName = props.selectedScope.find(s => s.id === datasetId)?.name || '未知知识库'
          return response.records?.map((r: any) => ({ ...r, datasetName, datasetId })) || []
        } catch (e) {
          console.error(`Search failed for dataset ${datasetId}:`, e)
          return []
        }
      })
      
      const results = await Promise.all(searchPromises)
      results.forEach(records => allRecords.push(...records))
      
      // 按相似度排序并取前 5 条
      allRecords.sort((a, b) => b.score - a.score)
      const topRecords = allRecords.slice(0, 5)
      
      if (topRecords.length > 0) {
        // 构建 dataset 内容，追加在前文之下
        const retrievedContent = topRecords.map((r, i) => {
          return `[知识库检索${i + 1}: ${r.datasetName}]\n${r.segment.content}`
        }).join('\n\n---\n\n')
        
        datasetContent += retrievedContent + '\n\n---\n\n'
        
        // 收集来源信息
        topRecords.forEach((r, idx) => {
          const docName = r.segment.document?.name || '未知文档'
          sources.push({
            id: r.segment.document_id,
            segmentId: r.segment.id || `${r.segment.document_id}-${idx}`,
            name: docName,
            displayName: `${docName} · 检索片段`,
            content: r.segment.content,
            datasetName: r.datasetName,
            datasetId: r.datasetId,
            segmentPosition: r.segment.position || idx + 1,
            score: r.score
          })
        })
      }
    }
    
    // Step 2: 调用 Dify Chat API 生成回答
    const userId = currentUser.value?.username || 'anonymous'
    
    // 更新状态为流式输出
    messages.value[aiMessageIndex].isThinking = false
    messages.value[aiMessageIndex].displayContent = ''
    messages.value[aiMessageIndex].sources = sources
    
    await chatApi.sendStream(
      {
        query: question,
        inputs: {
          dataset: datasetContent || '未选择知识库或未找到相关内容'
        },
        user: userId,
        conversation_id: conversationId.value || undefined
      },
      // onMessage: 收到流式内容
      (chunk, fullAnswer) => {
        messages.value[aiMessageIndex].content = fullAnswer
        // 解析 think 内容和主内容
        const { thinkContent, mainContent } = parseThinkContent(fullAnswer)
        messages.value[aiMessageIndex].thinkContent = thinkContent
        messages.value[aiMessageIndex].displayContent = formatMarkdown(mainContent)
        scrollToBottom()
      },
      // onEnd: 流式结束
      (event) => {
        if (event.conversation_id) {
          conversationId.value = event.conversation_id
        }
        // 最终格式化处理
        const finalContent = messages.value[aiMessageIndex].content
        const { thinkContent, mainContent } = parseThinkContent(finalContent)
        messages.value[aiMessageIndex].thinkContent = thinkContent
        messages.value[aiMessageIndex].displayContent = formatMarkdown(mainContent)
        
        // 如果有引用资源，添加到 sources
        if (event.metadata?.retriever_resources) {
          const apiSources = event.metadata.retriever_resources.map(r => ({
            id: r.document_id,
            name: r.document_name,
            content: r.content,
            datasetName: r.dataset_name
          }))
          if (apiSources.length > 0 && sources.length === 0) {
            messages.value[aiMessageIndex].sources = apiSources
          }
        }
        isAITyping.value = false
        currentTaskId.value = ''
      },
      // onError: 错误处理
      (error) => {
        console.error('Chat API error:', error)
        messages.value[aiMessageIndex].content = `抱歉，生成回答时出现错误：${error.message}`
        messages.value[aiMessageIndex].displayContent = messages.value[aiMessageIndex].content
        isAITyping.value = false
        currentTaskId.value = ''
      },
      // onTaskId: 获取 task_id 用于停止生成
      (taskId) => {
        currentTaskId.value = taskId
      }
    )
  } catch (err) {
    console.error('RAG error:', err)
    messages.value[aiMessageIndex].isThinking = false
    messages.value[aiMessageIndex].content = '抱歉，处理您的问题时出现错误，请稍后重试。'
    messages.value[aiMessageIndex].displayContent = messages.value[aiMessageIndex].content
    isAITyping.value = false
  }
}

// 模拟回复（当没有选择知识库或 API 出错时）- 保留作为备用
const handleMockResponse = async (aiMessageIndex: number, question: string) => {
  const thinkingDelay = 1200
  await new Promise(resolve => setTimeout(resolve, thinkingDelay))
  
  const mockResponses = [
    {
      content: `根据知识库中的文档分析，关于"${question}"，我为您整理了以下要点：\n\n1. **核心概述**：这是一个值得深入探讨的问题。\n\n2. **关键发现**：通过分析多个文档，发现了一些重要的关联性。\n\n3. **建议行动**：建议您选择指定的知识库范围获取更精准的结果。`,
      sources: props.recentFiles.slice(0, 2)
    }
  ]
  
  const response = mockResponses[0]
  
  messages.value[aiMessageIndex].isThinking = false
  messages.value[aiMessageIndex].content = response.content
  messages.value[aiMessageIndex].sources = response.sources
  messages.value[aiMessageIndex].displayContent = ''
  
  await typeWriterEffect(aiMessageIndex, response.content)
}
</script>

<style lang="less" scoped>
@import '../less/variables.less';

// 遮罩层
.chat-mask {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  background: rgba(0, 0, 0, 0.2);
  z-index: 998;
  backdrop-filter: blur(2px);
}

// 动画
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.slide-right-enter-active,
.slide-right-leave-active {
  transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.slide-right-enter-from,
.slide-right-leave-to {
  transform: translateX(100%);
}

.chat-panel {
  position: fixed;
  top: 60px; // header height
  right: 0;
  bottom: 0;
  width: 50vw; // 占屏幕宽度的一半
  min-width: 400px; // 最小宽度
  max-width: 800px; // 最大宽度
  background: rgba(255, 255, 255, 0.95); // 更不透明
  backdrop-filter: blur(20px) saturate(180%); // Stronger blur and saturation
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border-left: 1px solid rgba(255, 255, 255, 0.3); // Subtle border
  z-index: 999;
  display: flex;
  flex-direction: column;
  overflow: hidden; // 防止内容溢出面板边界
  box-shadow: -8px 0 32px rgba(0, 0, 0, 0.08), 0 0 1px rgba(0, 0, 0, 0.05); // Multi-layered shadow
  padding-bottom: 0; // Remove padding, footer handles it
  
  .chat-panel-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px 24px;
    border-bottom: 1px solid rgba(0, 0, 0, 0.04);
    background: rgba(255, 255, 255, 0.5);
    
    .chat-title {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 18px;
      font-weight: 600;
      color: @text-primary;
      letter-spacing: -0.02em;
      
      .chat-icon {
        font-size: 20px;
        background: linear-gradient(135deg, @primary-color, @primary-color-light);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
      }
    }
    
    .header-actions {
      display: flex;
      align-items: center;
      gap: 4px;
      
      .new-chat-btn {
        font-size: 13px;
        color: @text-secondary;
        border-radius: 8px;
        padding: 6px 12px;
        
        .el-icon {
          margin-right: 4px;
        }
        
        &:hover {
          color: @primary-color;
          background: rgba(24, 144, 255, 0.06);
        }
      }
    }
    
    .close-chat-btn {
      color: @text-tertiary;
      transition: all 0.2s;
      
      &:hover {
        background: rgba(0, 0, 0, 0.04);
        color: @text-primary;
        transform: rotate(90deg);
      }
    }
  }
  
  // 历史对话抽屉
  .history-drawer {
    position: absolute;
    top: 56px; // 头部高度
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(255, 255, 255, 0.98);
    backdrop-filter: blur(20px);
    z-index: 10;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    
    .history-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 20px;
      border-bottom: 1px solid rgba(0, 0, 0, 0.06);
      
      .history-title {
        font-size: 16px;
        font-weight: 600;
        color: @text-primary;
      }
    }
    
    .history-loading,
    .history-empty {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      color: @text-tertiary;
      font-size: 14px;
    }
    
    .history-loading .loading-spin {
      animation: spin 1s linear infinite;
      font-size: 24px;
      color: @primary-color;
    }
    
    .history-list {
      flex: 1;
      overflow-y: auto;
      padding: 12px;
      
      &::-webkit-scrollbar {
        width: 4px;
      }
      &::-webkit-scrollbar-thumb {
        background: rgba(0, 0, 0, 0.1);
        border-radius: 2px;
      }
    }
    
    .history-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 16px;
      border-radius: 12px;
      cursor: pointer;
      transition: all 0.2s;
      margin-bottom: 4px;
      
      &:hover {
        background: rgba(24, 144, 255, 0.06);
        
        .history-delete-btn {
          opacity: 1;
        }
      }
      
      &.active {
        background: rgba(24, 144, 255, 0.1);
        border: 1px solid rgba(24, 144, 255, 0.2);
        
        .history-item-name {
          color: @primary-color;
        }
      }
      
      .history-item-content {
        flex: 1;
        min-width: 0;
        
        .history-item-name {
          font-size: 14px;
          font-weight: 500;
          color: @text-primary;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          margin-bottom: 4px;
        }
        
        .history-item-time {
          font-size: 12px;
          color: @text-tertiary;
        }
      }
      
      .history-delete-btn {
        opacity: 0;
        transition: opacity 0.2s;
        color: @text-tertiary;
        flex-shrink: 0;
        
        &:hover {
          color: #ff4d4f;
        }
      }
    }
    
    .history-load-more {
      text-align: center;
      padding: 12px;
      color: @primary-color;
      font-size: 13px;
      cursor: pointer;
      border-radius: 8px;
      transition: background 0.2s;
      
      &:hover {
        background: rgba(24, 144, 255, 0.06);
      }
    }
  }
  
  // 加载历史消息
  .messages-loading {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    color: @text-tertiary;
    font-size: 14px;
    padding: 40px 0;
    
    .loading-spin {
      animation: spin 1s linear infinite;
      font-size: 24px;
      color: @primary-color;
    }
  }
  
  .chat-messages {
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
    padding: 24px;
    padding-bottom: 140px; // Space for the docked input box
    scroll-behavior: smooth;
    
    &::-webkit-scrollbar {
      width: 6px;
    }
    
    &::-webkit-scrollbar-track {
      background: transparent;
    }
    
    &::-webkit-scrollbar-thumb {
      background: rgba(0, 0, 0, 0.1);
      border-radius: 3px;
      
      &:hover {
        background: rgba(0, 0, 0, 0.2);
      }
    }
  }
}

// 欢迎消息
.welcome-message {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: @spacing-xxl;
  height: 100%;
  
  .welcome-icon {
    width: 84px;
    height: 84px;
    background: linear-gradient(135deg, #e6f7ff 0%, #f0f5ff 100%);
    border-radius: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: @primary-color;
    margin-bottom: 24px;
    box-shadow: 0 8px 24px rgba(24, 144, 255, 0.12);
    position: relative;
    
    &::after {
      content: '';
      position: absolute;
      inset: -4px;
      border-radius: 32px;
      padding: 2px;
      background: linear-gradient(135deg, rgba(24, 144, 255, 0.3), transparent);
      -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
      mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
      -webkit-mask-composite: xor;
      mask-composite: exclude;
    }
    
    .el-icon {
        font-size: 36px;
    }
  }
  
  @keyframes pulse {
    0%, 100% { transform: scale(1); box-shadow: 0 8px 24px rgba(24, 144, 255, 0.12); }
    50% { transform: scale(1.05); box-shadow: 0 12px 32px rgba(24, 144, 255, 0.2); }
  }
  
  h3 {
    font-size: @font-size-xl;
    color: @text-primary;
    margin: 0 0 @spacing-sm;
  }
  
  p {
    font-size: @font-size-md;
    color: @text-tertiary;
    margin: 0 0 @spacing-lg;
  }
  
  .quick-questions {
    display: flex;
    gap: @spacing-md;
    flex-wrap: wrap;
    justify-content: center;
    
    .quick-question {
      display: flex;
      align-items: center;
      gap: @spacing-xs;
      padding: @spacing-sm @spacing-md;
      background: @bg-hover;
      border-radius: @border-radius-md;
      color: @text-secondary;
      cursor: pointer;
      transition: all 0.2s cubic-bezier(0.2, 0, 0, 1);
      border: 1px solid transparent;
      
      &:hover {
        background: white;
        border-color: rgba(24, 144, 255, 0.2);
        color: @primary-color;
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
      }
    }
  }
}

// 消息样式
.message {
  display: flex;
  gap: @spacing-md;
  margin-bottom: @spacing-lg;
  animation: fadeInUp 0.3s ease;
  
  @keyframes fadeInUp {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
  }
  
  &.user-message {
    flex-direction: row-reverse;
    
    .message-content {
      align-items: flex-end;
    }
    
    .message-bubble {
      background: linear-gradient(135deg, @primary-color 0%, @primary-color-light 100%);
      color: white;
      border-radius: @border-radius-lg @border-radius-lg 0 @border-radius-lg;
    }
  }
  
  &.ai-message {
    .message-bubble {
      background: @bg-card;
      color: @text-primary;
      border-radius: @border-radius-lg @border-radius-lg @border-radius-lg 0;
      box-shadow: @shadow-sm;
    }
  }
}

.message-avatar {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  
  &.user-avatar {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
  }
  
  &.ai-avatar {
    background: linear-gradient(135deg, @primary-color 0%, @primary-color-light 100%);
    color: white;
  }
}

.message-content {
  display: flex;
  flex-direction: column;
  max-width: 95%; // 加宽消息内容区域
  min-width: 0; // 防止 flex 子元素溢出
  overflow: hidden; // 阻止内容溢出
}

.message-bubble {
  padding: @spacing-md;
  font-size: 15px;
  line-height: 1.8;
  white-space: normal;  // 允许正常换行
  word-break: break-word;
  overflow: hidden; // 防止内容溢出气泡
  max-width: 100%;
}

.message-time {
  font-size: @font-size-xs;
  color: @text-tertiary;
  margin-top: @spacing-xs;
}

// 消息操作按钮
.message-actions {
  display: flex;
  align-items: center;
  gap: 2px;
  margin-top: 6px;
  opacity: 0;
  transition: opacity 0.2s;
  
  .action-btn {
    color: @text-tertiary;
    padding: 4px 8px;
    border-radius: 6px;
    font-size: 14px;
    
    &:hover {
      color: @primary-color;
      background: rgba(24, 144, 255, 0.06);
    }
  }
}

.ai-message:hover .message-actions {
  opacity: 1;
}

// 思考中动画
.thinking-indicator {
  display: flex;
  align-items: center;
  gap: @spacing-sm;
  
  .thinking-dots {
    display: flex;
    gap: 4px;
    
    span {
      width: 8px;
      height: 8px;
      background: @primary-color;
      border-radius: 50%;
      animation: thinking 1.4s ease-in-out infinite;
      
      &:nth-child(2) { animation-delay: 0.2s; }
      &:nth-child(3) { animation-delay: 0.4s; }
    }
  }
  
  @keyframes thinking {
    0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
    40% { transform: scale(1); opacity: 1; }
  }
  
  .thinking-text {
    font-size: @font-size-sm;
    color: @text-tertiary;
  }
}

// 正在整理回答的提示
.thinking-progress {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #7c3aed;
  font-size: 13px;
  
  .loading-icon {
    animation: spin 1s linear infinite;
  }
  
  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
}

// AI 文本样式
.ai-text {
  line-height: 1.8;
  overflow-wrap: break-word;
  word-break: break-word;
  overflow: hidden;
  
  :deep(strong) {
    font-weight: 600;
    color: @text-primary;
  }
  
  :deep(em) {
    font-style: italic;
  }
  
  :deep(pre) {
    overflow-x: auto;
    max-width: 100%;
  }
  
  :deep(p) {
    overflow-wrap: break-word;
    word-break: break-word;
  }
  
  :deep(table) {
    display: block;
    overflow-x: auto;
    max-width: 100%;
  }
}

// 可折叠思考区域
.think-section {
  margin-bottom: 12px;
  
  :deep(.el-collapse) {
    border: none;
    background: transparent;
  }
  
  :deep(.el-collapse-item__header) {
    background: linear-gradient(135deg, rgba(147, 112, 219, 0.1) 0%, rgba(100, 149, 237, 0.08) 100%);
    border: 1px solid rgba(147, 112, 219, 0.2);
    border-radius: 8px;
    padding: 8px 12px;
    height: auto;
    line-height: 1.4;
    font-size: 13px;
    color: #7c3aed;
    
    &.is-active {
      border-radius: 8px 8px 0 0;
    }
  }
  
  :deep(.el-collapse-item__wrap) {
    border: 1px solid rgba(147, 112, 219, 0.2);
    border-top: none;
    border-radius: 0 0 8px 8px;
    background: rgba(147, 112, 219, 0.04);
  }
  
  :deep(.el-collapse-item__content) {
    padding: 12px;
  }
  
  .think-title {
    display: flex;
    align-items: center;
    gap: 6px;
    
    .el-icon {
      font-size: 14px;
    }
  }
  
  .think-content {
    font-size: 13px;
    line-height: 1.6;
    color: @text-secondary;
    white-space: pre-wrap;
    word-break: break-word;
  }
}

// 来源引用
.message-sources {
  margin-top: @spacing-md;
  padding-top: @spacing-md;
  border-top: 1px solid @border-color;
  
  .sources-title {
    display: flex;
    align-items: center;
    gap: @spacing-xs;
    font-size: @font-size-sm;
    color: @text-tertiary;
    margin-bottom: @spacing-sm;
  }
  
  .sources-list {
    display: flex;
    flex-wrap: wrap;
    gap: @spacing-xs;
  }
  
  .source-tag {
    cursor: pointer;
    transition: all @transition-fast;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    
    .el-icon {
      margin-right: 4px;
      flex-shrink: 0;
    }
    
    &:hover {
      color: @primary-color;
      border-color: @primary-color;
    }
  }
}

// 底部聊天输入
.chat-footer {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  pointer-events: none;
  display: flex;
  justify-content: center;
  padding-bottom: 40px;
  transition: all 0.4s cubic-bezier(0.2, 0, 0, 1);
  
  .chat-input-container {
    width: 640px;
    max-width: 90%;
    pointer-events: auto;
    background: rgba(255, 255, 255, 0.9);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    padding: 12px;
    border-radius: 20px;
    box-shadow: 
      0 12px 32px rgba(0, 0, 0, 0.08),
      0 2px 8px rgba(0, 0, 0, 0.04),
      inset 0 0 0 1px rgba(255, 255, 255, 0.5);
    border: 1px solid rgba(255, 255, 255, 0.2);
    transition: all 0.4s cubic-bezier(0.2, 0, 0, 1);
    transform-origin: bottom center;
  }
  
  // 对话面板展开时：输入框吸附到右侧底部
  &.expanded {
    left: auto;
    right: 0;
    width: 50vw; // 与 chat-panel 宽度保持一致
    min-width: 400px;
    max-width: 800px;
    justify-content: stretch;
    padding: 12px 16px 16px; // Add padding to separate from edges slightly
    background: transparent; // No background for the wrapper
    
    .chat-input-container {
      width: 100%;
      max-width: 100%;
      border-radius: 16px;
      box-shadow: 
        0 -4px 20px rgba(0, 0, 0, 0.04),
        0 -1px 4px rgba(0, 0, 0, 0.02);
      background: rgba(255, 255, 255, 0.85); // Nearly opaque when docked
    }
  }
  
  // 输入引导提示样式 - 更紧凑的内嵌卡片设计
  .input-guidance {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    margin-bottom: 8px;
    background: rgba(24, 144, 255, 0.08); // Subtle blue tint
    border-radius: 12px;
    border: 1px solid rgba(24, 144, 255, 0.1);
    animation: guidanceSlideIn 0.4s ease-out;
    position: relative;
    overflow: hidden;
    backdrop-filter: blur(10px);

    
    // 左侧装饰条
    &::before {
      content: '';
      position: absolute;
      left: 0;
      top: 0;
      bottom: 0;
      width: 3px;
      background: linear-gradient(180deg, @primary-color 0%, @primary-color-light 100%);
      border-radius: 3px 0 0 3px;
    }
    
    @keyframes guidanceSlideIn {
      from { 
        opacity: 0; 
        transform: translateY(10px); 
      }
      to { 
        opacity: 1; 
        transform: translateY(0); 
      }
    }
    
    .guidance-icon {
      width: 32px;
      height: 32px;
      border-radius: @border-radius-sm;
      background: linear-gradient(135deg, @primary-color 0%, @primary-color-light 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      flex-shrink: 0;
      box-shadow: 0 2px 8px rgba(24, 144, 255, 0.3);
      
      .el-icon {
        font-size: 16px;
      }
    }
    
    .guidance-content {
      flex: 1;
      display: flex;
      align-items: center;
      gap: @spacing-md;
      min-width: 0;
      
      .guidance-text {
        font-size: @font-size-sm;
        color: @text-secondary;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      
      .guidance-actions {
        display: flex;
        gap: @spacing-xs;
        flex-shrink: 0;
        
        .el-button {
          border-radius: @border-radius-md;
          padding: 6px 12px;
          font-size: @font-size-xs;
          
          .el-icon {
            margin-right: 3px;
          }
        }
      }
    }
  }
  
  // 已选知识范围显示
  .selected-scope {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    margin-bottom: 4px;
    background: rgba(255, 255, 255, 0.5);
    border-radius: 12px;
    border: 1px solid rgba(0, 0, 0, 0.05);
    flex-wrap: wrap;
    
    .scope-label {
      font-size: @font-size-sm;
      color: @text-secondary;
      flex-shrink: 0;
    }
    
    .scope-tags {
      display: flex;
      flex-wrap: wrap;
      gap: @spacing-xs;
      flex: 1;
      
      .el-tag {
        display: flex;
        align-items: center;
        gap: 4px;
        
        .el-icon {
          font-size: 12px;
        }
      }
    }
  }
  
  .chat-input-wrapper {
    background: transparent; // Container handles the background
    padding: 0; // Remove extra padding
    border-radius: 0;
    box-shadow: none; // Container handles shadow
    
    .chat-input {
      :deep(.el-textarea__inner) {
        border: none;
        box-shadow: none;
        resize: none;
        padding: 8px 4px;
        font-size: 15px;
        background: transparent;
        
        &::placeholder {
          color: rgba(0, 0, 0, 0.4);
        }
      }
    }
    
    .chat-controls {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: 4px;
      padding-top: 8px;
      border-top: 1px solid rgba(0, 0, 0, 0.06);
    }
    
    .control-left {
      display: flex;
      align-items: center;
      gap: @spacing-sm;
    }
    
    .mode-btn {
      border-radius: 20px;
      color: @primary-color;
      border: 1px solid @primary-color;
      background: rgba(24, 144, 255, 0.04);
      padding: 6px 16px;
      font-size: 15px;
      height: 36px;
      transition: all 0.2s;
      
      &.active {
        color: @primary-color;
        border-color: @primary-color;
        background: rgba(24, 144, 255, 0.1);
      }
      
      .el-icon {
        margin-right: 6px;
        font-size: 16px;
      }
    }
    
    .kb-select-btn {
      border-radius: 20px;
      color: @primary-color;
      border: 1px solid @primary-color;
      background: rgba(24, 144, 255, 0.04);
      padding: 6px 16px;
      font-size: 15px;
      height: 36px;
      transition: all 0.2s;
      
      &.active {
        color: @primary-color;
        border-color: @primary-color;
        background: linear-gradient(135deg, rgba(24, 144, 255, 0.08) 0%, rgba(24, 144, 255, 0.03) 100%);
        box-shadow: 0 2px 8px rgba(24, 144, 255, 0.15);
      }
      
      .el-icon {
        margin-right: 6px;
        font-size: 16px;
        
        &.arrow {
          margin-left: 6px;
          margin-right: 0;
          font-size: 14px;
        }
      }
    }
    
    .control-right {
      display: flex;
      align-items: center;
      gap: @spacing-sm;
    }
    
    .icon-btn {
      border: none;
      background: transparent;
      color: @text-tertiary;
      
      &:hover {
        color: @text-secondary;
        background: @bg-hover;
      }
      
      &.active {
        color: @primary-color;
        background: rgba(24, 144, 255, 0.08);
      }
    }
    
    .send-btn {
      width: 36px;
      height: 36px;
      transition: all @transition-normal;
      
      &:not(:disabled):hover {
        transform: scale(1.1);
        box-shadow: 0 4px 12px rgba(24, 144, 255, 0.4);
      }
      
      &:not(:disabled):active {
        transform: scale(0.95);
      }
    }
    
    .stop-btn {
      animation: stopPulse 1.5s ease-in-out infinite;
      
      &:hover {
        transform: scale(1.1);
        box-shadow: 0 4px 12px rgba(245, 63, 63, 0.4);
      }
    }
    
    @keyframes stopPulse {
      0%, 100% { box-shadow: 0 0 0 0 rgba(245, 63, 63, 0.4); }
      50% { box-shadow: 0 0 0 6px rgba(245, 63, 63, 0); }
    }
  }
}

// 滑入动画
.slide-up-enter-active,
.slide-up-leave-active {
  transition: all 0.3s ease;
}

.slide-up-enter-from,
.slide-up-leave-to {
  opacity: 0;
  transform: translate(50%, 0); // Side panel slides from right? No, previous was translate(-50%, 20px) which is weird for side panel.
  // Actually line 3064 said translate(-50%, 20px) for slide-up. 
  // But line 271 logic is v-if showChatPanel.
  // Wait, the chat panel CSS (line 2750 approx) says right: 0, width: 420px. So it's a side panel.
  // The transition name is "slide-up".
  // Maybe it slides up from bottom? 
  // Line 3063: transform: translate(-50%, 20px). That looks like it centers it? 
  // But position is fixed right:0.
  // I will make it slide from right to left for better UX since it serves as a side panel.
  transform: translateX(100%);
}

// 历史对话抽屉动画
.history-slide-enter-active,
.history-slide-leave-active {
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.history-slide-enter-from,
.history-slide-leave-to {
  opacity: 0;
  transform: translateY(-20px);
}

  // Markdown 内容样式
  :deep(.markdown-body) {
    font-size: @font-size-md;
    line-height: 1.6;
    color: @text-primary;
    
    p {
      margin: 0 0 0.8em;
      
      &:last-child {
        margin-bottom: 0;
      }
    }
    
    h1, h2, h3, h4, h5, h6 {
      font-weight: 600;
      margin-top: 1.2em;
      margin-bottom: 0.6em;
      line-height: 1.3;
      color: @text-primary;
      
      &:first-child {
        margin-top: 0;
      }
    }
    
    h1 { font-size: 1.6em; border-bottom: 1px solid @border-color-light; padding-bottom: 0.3em; }
    h2 { font-size: 1.4em; border-bottom: 1px solid @border-color-light; padding-bottom: 0.3em; }
    h3 { font-size: 1.25em; }
    h4 { font-size: 1.1em; }
    
    ul, ol {
      padding-left: 1.5em;
      margin-bottom: 1em;
      
      li {
        margin-bottom: 0.25em;
        position: relative;
        
        &::marker {
          color: @text-tertiary;
        }
      }
    }
    
    // 列表嵌套优化
    li > p {
      margin-bottom: 0.5em;
    }
    
    blockquote {
      padding: 0.5em 1em;
      color: @text-secondary;
      border-left: 3px solid @primary-color;
      background: rgba(24, 144, 255, 0.04);
      border-radius: 0 @border-radius-sm @border-radius-sm 0;
      margin: 0 0 1em 0;
      
      p:last-child {
        margin-bottom: 0;
      }
    }
    
    // 代码块样式
    pre {
      padding: 12px 16px;
      overflow: auto;
      font-size: 0.9em;
      line-height: 1.5;
      background-color: @bg-primary;
      border-radius: @border-radius-md;
      margin-bottom: 1em;
      border: 1px solid @border-color-light;
      
      code {
        padding: 0;
        margin: 0;
        font-size: 100%;
        word-break: normal;
        white-space: pre;
        background: transparent;
        border: 0;
        color: @text-secondary; // 默认深灰
        font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, Courier, monospace;
      }
    }
    
    // 行内代码样式
    :not(pre) > code {
      font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, Courier, monospace;
      padding: 0.2em 0.4em;
      margin: 0 0.1em;
      font-size: 0.9em;
      background-color: rgba(175, 184, 193, 0.2);
      border-radius: 4px;
      color: @primary-color-dark;
    }
    
    table {
      border-collapse: collapse;
      width: 100%;
      margin-bottom: 1em;
      display: block;
      overflow-x: auto;
      
      th, td {
        border: 1px solid @border-color;
        padding: 8px 12px;
      }
      
      th {
        font-weight: 600;
        background-color: @bg-primary;
        text-align: left;
      }
      
      tr:nth-child(2n) {
        background-color: rgba(0, 0, 0, 0.01);
      }
    }
    
    img {
      max-width: 100%;
      box-sizing: content-box;
      background-color: #fff;
      border-radius: @border-radius-md;
      margin: 0.5em 0;
      box-shadow: @shadow-xs;
    }
    
    hr {
      height: 1px;
      padding: 0;
      margin: 24px 0;
      background-color: @border-color;
      border: 0;
    }
    
    a {
      color: @primary-color;
      text-decoration: none;
      border-bottom: 1px solid transparent;
      transition: all @transition-fast;
      
      &:hover {
        border-bottom-color: @primary-color;
      }
    }
    
    strong {
      font-weight: 600;
      color: @text-primary;
    }
  }
</style>
