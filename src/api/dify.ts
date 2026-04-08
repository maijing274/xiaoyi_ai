// Dify 知识库 API 封装
import { DIFY_CONFIG, getDifyAuthHeaders, getDifyUploadHeaders } from './config'
import type {
    Dataset,
    CreateDatasetRequest,
    DatasetListResponse,
    Document,
    CreateDocumentByTextRequest,
    CreateDocumentByFileData,
    DocumentResponse,
    DocumentListResponse,
    IndexingStatusResponse,
    Segment,
    SegmentListResponse,
    CreateSegmentRequest,
    CreateSegmentResponse,
    RetrieveRequest,
    RetrieveResponse,
} from './types'

const getBaseUrl = () => DIFY_CONFIG.baseUrl

// ============ 知识库 API ============

export const datasetApi = {
    /**
     * 获取知识库列表
     */
    list: async (page = 1, limit = 20): Promise<DatasetListResponse> => {
        const response = await fetch(
            `${getBaseUrl()}/datasets?page=${page}&limit=${limit}`,
            {
                method: 'GET',
                headers: getDifyAuthHeaders(),
            }
        )

        if (!response.ok) {
            throw new Error(`Failed to list datasets: ${response.status}`)
        }

        return response.json()
    },

    /**
     * 创建知识库
     */
    create: async (data: CreateDatasetRequest): Promise<Dataset> => {
        const response = await fetch(`${getBaseUrl()}/datasets`, {
            method: 'POST',
            headers: getDifyAuthHeaders(),
            body: JSON.stringify(data),
        })

        if (!response.ok) {
            const error = await response.json()
            // 处理 409 冲突错误（名称已存在）
            if (response.status === 409) {
                throw new Error(`知识库名称"${data.name}"已存在，请使用其他名称`)
            }
            throw new Error(error.message || `创建知识库失败: ${response.status}`)
        }

        return response.json()
    },

    /**
     * 获取知识库详情
     */
    get: async (datasetId: string): Promise<Dataset> => {
        const response = await fetch(`${getBaseUrl()}/datasets/${datasetId}`, {
            method: 'GET',
            headers: getDifyAuthHeaders(),
        })

        if (!response.ok) {
            throw new Error(`Failed to get dataset: ${response.status}`)
        }

        return response.json()
    },

    /**
     * 更新知识库
     */
    update: async (datasetId: string, data: Partial<CreateDatasetRequest>): Promise<Dataset> => {
        const response = await fetch(`${getBaseUrl()}/datasets/${datasetId}`, {
            method: 'PATCH',
            headers: getDifyAuthHeaders(),
            body: JSON.stringify(data),
        })

        if (!response.ok) {
            throw new Error(`Failed to update dataset: ${response.status}`)
        }

        return response.json()
    },

    /**
     * 删除知识库
     */
    delete: async (datasetId: string): Promise<void> => {
        const response = await fetch(`${getBaseUrl()}/datasets/${datasetId}`, {
            method: 'DELETE',
            headers: getDifyAuthHeaders(),
        })

        if (!response.ok && response.status !== 204) {
            throw new Error(`Failed to delete dataset: ${response.status}`)
        }
    },
}

// ============ 文档 API ============

export const documentApi = {
    /**
     * 获取知识库中的文档列表
     */
    list: async (datasetId: string, page = 1, limit = 20, keyword?: string): Promise<DocumentListResponse> => {
        let url = `${getBaseUrl()}/datasets/${datasetId}/documents?page=${page}&limit=${limit}`
        if (keyword) {
            url += `&keyword=${encodeURIComponent(keyword)}`
        }

        const response = await fetch(url, {
            method: 'GET',
            headers: getDifyAuthHeaders(),
        })

        if (!response.ok) {
            throw new Error(`Failed to list documents: ${response.status}`)
        }

        return response.json()
    },

    /**
     * 通过文本创建文档
     */
    createByText: async (datasetId: string, data: CreateDocumentByTextRequest): Promise<DocumentResponse> => {
        const response = await fetch(
            `${getBaseUrl()}/datasets/${datasetId}/document/create-by-text`,
            {
                method: 'POST',
                headers: getDifyAuthHeaders(),
                body: JSON.stringify(data),
            }
        )

        if (!response.ok) {
            const error = await response.json()
            throw new Error(error.message || `Failed to create document: ${response.status}`)
        }

        return response.json()
    },

    /**
     * 通过文件创建文档
     */
    createByFile: async (
        datasetId: string,
        file: File,
        options?: CreateDocumentByFileData
    ): Promise<DocumentResponse> => {
        const formData = new FormData()
        formData.append('file', file)

        if (options) {
            formData.append('data', JSON.stringify(options))
        } else {
            // 父子分段模式：父段 2000 tokens，子段 200 tokens
            formData.append('data', JSON.stringify({
                indexing_technique: 'high_quality',
                doc_form: 'hierarchical_model',
                doc_language: 'Chinese',
                embedding_model: 'bge-m3',
                embedding_model_provider: 'openai_api_compatible',
                process_rule: {
                    mode: 'custom',
                    rules: {
                        pre_processing_rules: [
                            { id: 'remove_extra_spaces', enabled: true },
                            { id: 'remove_urls_emails', enabled: false }
                        ],
                        segmentation: {
                            separator: '\n\n',
                            max_tokens: 2000
                        },
                        parent_mode: 'paragraph',
                        subchunk_segmentation: {
                            separator: '\n\n',
                            max_tokens: 200,
                            chunk_overlap: 50
                        }
                    }
                }
            }))
        }

        const response = await fetch(
            `${getBaseUrl()}/datasets/${datasetId}/document/create-by-file`,
            {
                method: 'POST',
                headers: getDifyUploadHeaders(),
                body: formData,
            }
        )

        if (!response.ok) {
            const error = await response.json()
            throw new Error(error.message || `Failed to upload document: ${response.status}`)
        }

        return response.json()
    },

    /**
     * 删除文档
     */
    delete: async (datasetId: string, documentId: string): Promise<void> => {
        const response = await fetch(
            `${getBaseUrl()}/datasets/${datasetId}/documents/${documentId}`,
            {
                method: 'DELETE',
                headers: getDifyAuthHeaders(),
            }
        )

        if (!response.ok) {
            throw new Error(`Failed to delete document: ${response.status}`)
        }
    },

    /**
     * 获取文档索引状态
     */
    getIndexingStatus: async (datasetId: string, batch: string): Promise<IndexingStatusResponse> => {
        const response = await fetch(
            `${getBaseUrl()}/datasets/${datasetId}/documents/${batch}/indexing-status`,
            {
                method: 'GET',
                headers: getDifyAuthHeaders(),
            }
        )

        if (!response.ok) {
            throw new Error(`Failed to get indexing status: ${response.status}`)
        }

        return response.json()
    },
}

// ============ 分段 API ============

export const segmentApi = {
    /**
     * 获取文档的分段列表
     * @param datasetId 知识库 ID
     * @param documentId 文档 ID
     * @param keyword 可选，搜索关键词
     * @param status 可选，分段状态过滤
     */
    list: async (
        datasetId: string,
        documentId: string,
        options?: { keyword?: string; status?: string; limit?: number; page?: number }
    ): Promise<SegmentListResponse> => {
        let url = `${getBaseUrl()}/datasets/${datasetId}/documents/${documentId}/segments`
        const params = new URLSearchParams()
        if (options?.keyword) params.append('keyword', options.keyword)
        if (options?.status) params.append('status', options.status)
        if (options?.limit) params.append('limit', String(options.limit))
        if (options?.page) params.append('page', String(options.page))
        if (params.toString()) url += `?${params.toString()}`

        const response = await fetch(url, {
            method: 'GET',
            headers: getDifyAuthHeaders(),
        })

        if (!response.ok) {
            throw new Error(`Failed to list segments: ${response.status}`)
        }

        return response.json()
    },

    /**
     * 创建分段
     * @param datasetId 知识库 ID
     * @param documentId 文档 ID
     * @param segments 分段内容列表
     */
    create: async (
        datasetId: string,
        documentId: string,
        segments: CreateSegmentRequest['segments']
    ): Promise<CreateSegmentResponse> => {
        const response = await fetch(
            `${getBaseUrl()}/datasets/${datasetId}/documents/${documentId}/segments`,
            {
                method: 'POST',
                headers: getDifyAuthHeaders(),
                body: JSON.stringify({ segments }),
            }
        )

        if (!response.ok) {
            throw new Error(`Failed to create segments: ${response.status}`)
        }

        return response.json()
    },

    /**
     * 更新分段
     * @param datasetId 知识库 ID
     * @param documentId 文档 ID
     * @param segmentId 分段 ID
     * @param data 更新内容
     */
    update: async (
        datasetId: string,
        documentId: string,
        segmentId: string,
        data: { content: string; answer?: string; keywords?: string[]; enabled?: boolean }
    ): Promise<{ data: Segment; doc_form: string }> => {
        const response = await fetch(
            `${getBaseUrl()}/datasets/${datasetId}/documents/${documentId}/segments/${segmentId}`,
            {
                method: 'POST',
                headers: getDifyAuthHeaders(),
                body: JSON.stringify({ segment: data }),
            }
        )

        if (!response.ok) {
            throw new Error(`Failed to update segment: ${response.status}`)
        }

        return response.json()
    },

    /**
     * 删除分段
     * @param datasetId 知识库 ID
     * @param documentId 文档 ID
     * @param segmentId 分段 ID
     */
    delete: async (datasetId: string, documentId: string, segmentId: string): Promise<void> => {
        const response = await fetch(
            `${getBaseUrl()}/datasets/${datasetId}/documents/${documentId}/segments/${segmentId}`,
            {
                method: 'DELETE',
                headers: getDifyAuthHeaders(),
            }
        )

        if (!response.ok) {
            throw new Error(`Failed to delete segment: ${response.status}`)
        }
    },
}

// ============ 检索 API ============

export const retrieveApi = {
    /**
     * 检索知识库
     */
    search: async (datasetId: string, query: string, options?: Partial<{
        top_k: number
        score_threshold: number
        score_threshold_enabled: boolean
    }>): Promise<RetrieveResponse> => {
        // 使用混合检索 + Rerank 模型
        const retrieval_model = {
            search_method: 'hybrid_search',      // 混合检索
            reranking_enable: true,              // 启用重排序
            reranking_mode: 'reranking_model',   // 使用 Rerank 模型
            reranking_model: {
                reranking_provider_name: 'openai_api_compatible',  // OpenAI API Compatible
                reranking_model_name: 'bge-reranker-large'
            },
            weights: null,
            top_k: options?.top_k ?? 5,
            score_threshold_enabled: options?.score_threshold_enabled ?? true,
            score_threshold: options?.score_threshold ?? 0.3
        }

        const response = await fetch(`${getBaseUrl()}/datasets/${datasetId}/retrieve`, {
            method: 'POST',
            headers: getDifyAuthHeaders(),
            body: JSON.stringify({
                query,
                retrieval_model
            }),
        })

        if (!response.ok) {
            const error = await response.json().catch(() => ({}))
            throw new Error(error.message || `Failed to retrieve: ${response.status}`)
        }

        return response.json()
    },

    /**
     * 在多个知识库中检索
     */
    searchMultiple: async (
        datasetIds: string[],
        query: string,
        options?: RetrieveRequest['retrieval_model']
    ): Promise<RetrieveResponse[]> => {
        const results = await Promise.all(
            datasetIds.map(id => retrieveApi.search(id, query, options))
        )
        return results
    },
}

// ============ Chat API ============

// Chat API 配置（使用独立的应用 API Key）
const getChatApiBaseUrl = () => {
    if (typeof window !== 'undefined' && window.location.protocol === 'https:') {
        return 'https://10.24.203.33/v1'
    }
    return 'http://10.24.203.33/v1'
}

const CHAT_API_CONFIG = {
    baseUrl: getChatApiBaseUrl(),
    appKey: 'app-Mws6exmwWqrmpSnE2rnLjJvc'
}

// Chat 消息事件类型
export interface ChatMessageEvent {
    event: 'message' | 'message_end' | 'error' | 'ping'
    task_id?: string
    message_id?: string
    conversation_id?: string
    answer?: string
    created_at?: number
    metadata?: {
        usage?: {
            total_tokens: number
            prompt_tokens: number
            completion_tokens: number
        }
        retriever_resources?: Array<{
            position: number
            dataset_id: string
            dataset_name: string
            document_id: string
            document_name: string
            segment_id: string
            score: number
            content: string
        }>
    }
    // error event fields
    status?: number
    code?: string
    message?: string
}

export interface ChatRequest {
    query: string
    inputs?: Record<string, string>
    response_mode?: 'streaming' | 'blocking'
    user: string
    conversation_id?: string
    files?: Array<{
        type: 'document' | 'image' | 'audio' | 'video' | 'custom'
        transfer_method: 'remote_url' | 'local_file'
        url?: string
        upload_file_id?: string
    }>
    auto_generate_name?: boolean
}

export interface ChatResponse {
    event: string
    task_id: string
    id: string
    message_id: string
    conversation_id: string
    mode: string
    answer: string
    metadata: {
        usage: {
            total_tokens: number
        }
        retriever_resources?: any[]
    }
    created_at: number
}

export const chatApi = {
    /**
     * 发送聊天消息（阻塞模式）
     */
    send: async (request: ChatRequest): Promise<ChatResponse> => {
        const response = await fetch(`${CHAT_API_CONFIG.baseUrl}/chat-messages`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${CHAT_API_CONFIG.appKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                ...request,
                response_mode: 'blocking'
            })
        })

        if (!response.ok) {
            const error = await response.json()
            throw new Error(error.message || `Chat API error: ${response.status}`)
        }

        return response.json()
    },

    /**
     * 发送聊天消息（流式模式）
     * @param request 请求参数
     * @param onMessage 收到消息回调
     * @param onEnd 结束回调
     * @param onError 错误回调
     */
    sendStream: async (
        request: ChatRequest,
        onMessage: (answer: string, fullAnswer: string) => void,
        onEnd?: (response: ChatMessageEvent) => void,
        onError?: (error: Error) => void,
        onTaskId?: (taskId: string) => void
    ): Promise<void> => {
        try {
            const response = await fetch(`${CHAT_API_CONFIG.baseUrl}/chat-messages`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${CHAT_API_CONFIG.appKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    ...request,
                    response_mode: 'streaming'
                })
            })

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.message || `Chat API error: ${response.status}`)
            }

            const reader = response.body?.getReader()
            if (!reader) {
                throw new Error('Response body is not readable')
            }

            const decoder = new TextDecoder()
            let fullAnswer = ''
            let buffer = ''

            while (true) {
                const { done, value } = await reader.read()
                if (done) break

                buffer += decoder.decode(value, { stream: true })

                // 解析 SSE 数据
                const lines = buffer.split('\n')
                buffer = lines.pop() || '' // 保留未完成的行

                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        const jsonStr = line.slice(6).trim()
                        if (!jsonStr) continue

                        try {
                            const event: ChatMessageEvent = JSON.parse(jsonStr)

                            if (event.event === 'message' && event.answer) {
                                fullAnswer += event.answer
                                // 传递原始内容，前端负责处理 think 标签的显示/折叠
                                onMessage(event.answer, fullAnswer)
                                // 通知 task_id
                                if (event.task_id && onTaskId) {
                                    onTaskId(event.task_id)
                                    onTaskId = undefined // 只通知一次
                                }
                            } else if (event.event === 'message_end') {
                                onEnd?.(event)
                            } else if (event.event === 'error') {
                                onError?.(new Error(event.message || 'Unknown error'))
                            }
                        } catch (e) {
                            // 忽略解析错误，可能是不完整的 JSON
                            console.warn('Failed to parse SSE data:', jsonStr)
                        }
                    }
                }
            }
        } catch (error) {
            onError?.(error as Error)
        }
    },

    /**
     * 停止生成
     */
    stop: async (taskId: string, user: string): Promise<void> => {
        await fetch(`${CHAT_API_CONFIG.baseUrl}/chat-messages/${taskId}/stop`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${CHAT_API_CONFIG.appKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ user })
        })
    },

    /**
     * 获取会话列表
     * @param user 用户标识
     * @param last_id 上一页最后一条记录的 ID（分页用）
     * @param limit 每页条数，默认 20，最大 100
     */
    getConversations: async (user: string, last_id?: string, limit = 20): Promise<ConversationListResponse> => {
        const params = new URLSearchParams({ user, limit: String(limit) })
        if (last_id) params.append('last_id', last_id)

        const response = await fetch(`${CHAT_API_CONFIG.baseUrl}/conversations?${params.toString()}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${CHAT_API_CONFIG.appKey}`,
                'Content-Type': 'application/json'
            }
        })

        if (!response.ok) {
            throw new Error(`Failed to get conversations: ${response.status}`)
        }

        return response.json()
    },

    /**
     * 获取会话的历史消息
     * @param conversationId 会话 ID
     * @param user 用户标识
     * @param first_id 当前页第一条记录的 ID（分页用）
     * @param limit 每页条数，默认 20
     */
    getMessages: async (conversationId: string, user: string, first_id?: string, limit = 20): Promise<MessageListResponse> => {
        const params = new URLSearchParams({ user, conversation_id: conversationId, limit: String(limit) })
        if (first_id) params.append('first_id', first_id)

        const response = await fetch(`${CHAT_API_CONFIG.baseUrl}/messages?${params.toString()}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${CHAT_API_CONFIG.appKey}`,
                'Content-Type': 'application/json'
            }
        })

        if (!response.ok) {
            throw new Error(`Failed to get messages: ${response.status}`)
        }

        return response.json()
    },

    /**
     * 删除会话
     */
    deleteConversation: async (conversationId: string, user: string): Promise<void> => {
        const response = await fetch(`${CHAT_API_CONFIG.baseUrl}/conversations/${conversationId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${CHAT_API_CONFIG.appKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ user })
        })

        if (!response.ok && response.status !== 204) {
            throw new Error(`Failed to delete conversation: ${response.status}`)
        }
    },

    /**
     * 重命名会话
     */
    renameConversation: async (conversationId: string, name: string, user: string): Promise<void> => {
        const response = await fetch(`${CHAT_API_CONFIG.baseUrl}/conversations/${conversationId}/name`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${CHAT_API_CONFIG.appKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name, user, auto_generate: false })
        })

        if (!response.ok) {
            throw new Error(`Failed to rename conversation: ${response.status}`)
        }
    }
}

// ============ 会话历史类型定义 ============

export interface ConversationItem {
    id: string
    name: string
    inputs: Record<string, any>
    status: string
    introduction: string
    created_at: number
    updated_at: number
}

export interface ConversationListResponse {
    data: ConversationItem[]
    has_more: boolean
    limit: number
}

export interface HistoryMessage {
    id: string
    conversation_id: string
    inputs: Record<string, any>
    query: string
    answer: string
    message_files: any[]
    feedback: any
    retriever_resources: any[]
    created_at: number
}

export interface MessageListResponse {
    data: HistoryMessage[]
    has_more: boolean
    limit: number
}

