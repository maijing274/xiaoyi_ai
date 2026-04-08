// Dify API 类型定义

// ============ 知识库 (Dataset) ============

export interface Dataset {
    id: string
    name: string
    description: string | null
    provider: string
    permission: 'only_me' | 'all_team_members' | 'partial_members'
    data_source_type: string | null
    indexing_technique: 'high_quality' | 'economy' | null
    app_count: number
    document_count: number
    word_count: number
    created_by: string
    created_at: number
    updated_by: string
    updated_at: number
    embedding_model: string | null
    embedding_model_provider: string | null
    embedding_available: boolean | null
}

export interface CreateDatasetRequest {
    name: string
    description?: string
    indexing_technique?: 'high_quality' | 'economy'
    permission?: 'only_me' | 'all_team_members' | 'partial_members'
    embedding_model?: string
    embedding_model_provider?: string
}

export interface DatasetListResponse {
    data: Dataset[]
    has_more: boolean
    limit: number
    total: number
    page: number
}

// ============ 文档 (Document) ============

export interface Document {
    id: string
    position: number
    data_source_type: string
    data_source_info: {
        upload_file_id?: string
    } | null
    dataset_process_rule_id: string | null
    name: string
    created_from: string
    created_by: string
    created_at: number
    tokens: number
    indexing_status: 'waiting' | 'indexing' | 'completed' | 'error' | 'paused'
    error: string | null
    enabled: boolean
    disabled_at: number | null
    disabled_by: string | null
    archived: boolean
    display_status: string
    word_count: number
    hit_count: number
    doc_form: string
}

export interface CreateDocumentByTextRequest {
    name: string
    text: string
    indexing_technique?: 'high_quality' | 'economy'
    doc_form?: 'text_model' | 'hierarchical_model' | 'qa_model'
    process_rule?: {
        mode: 'automatic' | 'custom'
        rules?: {
            pre_processing_rules?: Array<{
                id: string
                enabled: boolean
            }>
            segmentation?: {
                separator?: string
                max_tokens?: number
            }
        }
    }
}

export interface CreateDocumentByFileData {
    indexing_technique?: 'high_quality' | 'economy'
    doc_form?: 'text_model' | 'hierarchical_model' | 'qa_model'
    process_rule?: {
        mode: 'automatic' | 'custom'
        rules?: {
            pre_processing_rules?: Array<{
                id: string
                enabled: boolean
            }>
            segmentation?: {
                separator?: string
                max_tokens?: number
            }
        }
    }
}

export interface DocumentResponse {
    document: Document
    batch: string
}

export interface DocumentListResponse {
    data: Document[]
    has_more: boolean
    limit: number
    total: number
    page: number
}

// ============ 索引状态 ============

export interface IndexingStatus {
    id: string
    indexing_status: 'waiting' | 'indexing' | 'completed' | 'error' | 'paused'
    processing_started_at: number | null
    parsing_completed_at: number | null
    cleaning_completed_at: number | null
    splitting_completed_at: number | null
    completed_at: number | null
    paused_at: number | null
    error: string | null
    stopped_at: number | null
    completed_segments: number
    total_segments: number
}

export interface IndexingStatusResponse {
    data: IndexingStatus[]
}

// ============ 分段 (Segment) ============

export interface Segment {
    id: string
    position: number
    document_id: string
    content: string
    answer: string | null
    word_count: number
    tokens: number
    keywords: string[]
    index_node_id: string
    index_node_hash: string
    hit_count: number
    enabled: boolean
    disabled_at: number | null
    disabled_by: string | null
    status: 'waiting' | 'indexing' | 'completed' | 'error' | 'paused'
    created_by: string
    created_at: number
    indexing_at: number | null
    completed_at: number | null
    error: string | null
    stopped_at: number | null
}

export interface SegmentListResponse {
    data: Segment[]
    has_more: boolean
    limit: number
    total: number
    page: number
}

export interface CreateSegmentRequest {
    segments: Array<{
        content: string
        answer?: string
        keywords?: string[]
    }>
}

export interface CreateSegmentResponse {
    data: Segment[]
    doc_form: string
}

// ============ 检索 (Retrieve) ============

export interface RetrieveRequest {
    query: string
    retrieval_model?: {
        search_method?: 'keyword_search' | 'semantic_search' | 'full_text_search' | 'hybrid_search'
        reranking_enable?: boolean
        reranking_model?: {
            reranking_provider_name?: string
            reranking_model_name?: string
        }
        top_k?: number
        score_threshold_enabled?: boolean
        score_threshold?: number
    }
}

export interface RetrieveSegment {
    id: string
    position: number
    document_id: string
    content: string
    answer: string | null
    word_count: number
    tokens: number
    keywords: string[]
    index_node_id: string
    index_node_hash: string
    hit_count: number
    enabled: boolean
    status: string
    created_by: string
    created_at: number
    document: {
        id: string
        data_source_type: string
        name: string
    }
}

export interface RetrieveResponse {
    query: {
        content: string
    }
    records: Array<{
        segment: RetrieveSegment
        score: number
    }>
}

// ============ 错误响应 ============

export interface DifyErrorResponse {
    code: string
    message: string
    status: number
}
