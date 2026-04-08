import { ref, computed, watch } from 'vue'
import { datasetApi, documentApi, retrieveApi } from '@/api/dify'
import { datasetMappingApi } from '@/api/datasetMapping'
import { fileDetailMappingApi } from '@/api/fileDetailMapping'
import type { Dataset, Document, RetrieveResponse } from '@/api/types'
import { useAuth } from './useAuth'

// ============ 类型定义 ============

export interface CollectionType {
    id: string
    name: string
    description: string
    type: string
    documentCount: number
    wordCount: number
    createdAt: number
    updatedAt: number
    modifyTime?: string  // 苍穹映射表的修改时间
    sizeBytes?: number   // 合集总字节大小
    files?: FileType[]
    fileCount?: number
}

export interface FileType {
    id: string
    name: string
    type: string
    status: 'waiting' | 'indexing' | 'completed' | 'error' | 'paused'
    progress?: number
    sizeBytes?: number
    createdAt: number
}

// ============ 工具函数 ============

/**
 * 将 Dify Dataset 转换为前端 Collection 类型
 */
const datasetToCollection = (dataset: Dataset): CollectionType => {
    let type = dataset.indexing_technique === 'economy' ? 'doc' : 'folder'
    let description = dataset.description || ''

    // 尝试从描述中解析 UI 类型 [icon:type]
    const iconMatch = description.match(/^\[icon:(\w+)\]/)
    if (iconMatch) {
        type = iconMatch[1] as any
        description = description.replace(/^\[icon:\w+\]/, '')
    }

    return {
        id: dataset.id,
        name: dataset.name,
        description: description,
        type: type as any,
        documentCount: dataset.document_count,
        wordCount: dataset.word_count,
        createdAt: dataset.created_at * 1000,
        updatedAt: dataset.updated_at * 1000,
    }
}

/**
 * 将 Dify Document 转换为前端 File 类型
 */
const documentToFile = (doc: Document): FileType => ({
    id: doc.id,
    name: doc.name,
    type: getFileTypeFromName(doc.name),
    status: doc.indexing_status,
    createdAt: doc.created_at * 1000,
})

/**
 * 从文件名获取文件类型
 */
const getFileTypeFromName = (name: string): string => {
    const ext = name.split('.').pop()?.toLowerCase()
    const typeMap: Record<string, string> = {
        pdf: 'pdf',
        doc: 'word',
        docx: 'word',
        xls: 'excel',
        xlsx: 'excel',
        ppt: 'ppt',
        pptx: 'ppt',
        txt: 'txt',
        md: 'markdown',
    }
    return typeMap[ext || ''] || 'file'
}

/**
 * 格式化字节数
 */
export const formatBytes = (bytes?: number) => {
    if (bytes === undefined || bytes === null || isNaN(bytes)) return '0 B'
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// ============ Composable ============

export function useKnowledgeBase() {
    const { currentUser, isLoggedIn } = useAuth()

    // 状态
    const collections = ref<CollectionType[]>([])
    const currentCollection = ref<CollectionType | null>(null)
    const currentFiles = ref<FileType[]>([])
    const isLoading = ref(false)
    const error = ref<string | null>(null)

    // 全局暂存文件大小与合集大小的映射表 { fileId: bytes } 和 { collectionId: bytes }
    const fileSizesMap = ref<Map<string, number>>(new Map())
    const collectionSizesMap = ref<Map<string, number>>(new Map())

    // 用户的知识库ID列表（从映射表获取）
    const userDatasetIds = ref<string[]>([])

    // ============ 合集操作 ============

    /**
     * 获取当前用户的所有知识库
     */
    const fetchCollections = async () => {
        if (!currentUser.value?.username) {
            collections.value = []
            return
        }

        isLoading.value = true
        error.value = null

        try {
            const mappingResponse = await datasetMappingApi.find(currentUser.value.username)
            const mappingList = mappingResponse.data?.rows || (Array.isArray(mappingResponse.data) ? mappingResponse.data : [])

            if (mappingList.length === 0) {
                userDatasetIds.value = []
                collections.value = []
                return
            }

            // 建立映射 ID -> Mapping 对象的 Map，便于快速查找
            const mappingMap = new Map(mappingList.map(item => [item.crrc_dateid, item]))
            userDatasetIds.value = Array.from(mappingMap.keys())

            // 2. 从 Dify 获取所有知识库
            const allDatasets = await datasetApi.list(1, 100)

            // 先拉取所有的文件明细来计算总大小
            let pageNo = 1
            const pageSize = 100
            let hasMore = true
            const fileSizes = new Map<string, number>()
            const colSizes = new Map<string, number>()

            while (hasMore) {
                try {
                    const res = await fileDetailMappingApi.find(currentUser.value.username, pageNo, pageSize)
                    let rows: any[] = []
                    let responseData = res.data

                    // 防御性：如果后台把 data 又包了一层 JSON 字符串
                    if (typeof responseData === 'string') {
                        try {
                            responseData = JSON.parse(responseData)
                        } catch (err) {
                            console.warn('Failed to parse res.data string:', responseData)
                        }
                    }

                    if (responseData?.rows) {
                        rows = responseData.rows
                    } else if (Array.isArray(responseData)) {
                        rows = responseData
                    } else if (Array.isArray(res)) {
                        rows = res as any
                    }

                    if (rows && rows.length > 0) {
                        rows.forEach((row: any) => {
                            const size = Number(row.crrc_filesize || row.crrc_size) || 0
                            const fileId = String(row.crrc_fileid || '').toLowerCase()
                            const dateId = String(row.crrc_dateid || '').toLowerCase()
                            if (fileId) fileSizes.set(fileId, size)
                            if (dateId) colSizes.set(dateId, (colSizes.get(dateId) || 0) + size)
                        })
                        // 检测最后一页逻辑
                        hasMore = res.data?.lastPage === false || rows.length === pageSize
                        pageNo++
                    } else {
                        hasMore = false
                    }
                } catch (e) {
                    console.error('拉取文件大小明细失败:', e)
                    break
                }
            }
            fileSizesMap.value = fileSizes
            collectionSizesMap.value = colSizes

            // 3. 过滤只显示当前用户的知识库
            const userDatasets = allDatasets.data.filter(d =>
                mappingMap.has(d.id)
            )

            collections.value = userDatasets.map(d => {
                const col = datasetToCollection(d)
                // 如果苍穹映射表中有简介，优先使用该简介（覆盖 Dify 的描述）
                const mapping = mappingMap.get(d.id)
                if (mapping && mapping.crrc_collections) {
                    col.description = mapping.crrc_collections
                }
                // 从苍穹映射表获取修改时间
                if (mapping && mapping.modifytime) {
                    col.modifyTime = mapping.modifytime
                }

                // 将前面汇总好的合集大小赋值进入实体
                col.sizeBytes = colSizes.get(String(d.id).toLowerCase()) || 0
                return col
            })
        } catch (e) {
            error.value = '获取知识库列表失败'
            console.error('Failed to fetch collections:', e)
        } finally {
            isLoading.value = false
        }
    }

    /**
     * 创建新知识库
     * @param name 合集名称
     * @param description 描述
     * @param type UI类型 (doc, pdf, audio, folder)
     */
    const createCollection = async (name: string, description: string, type: string = 'folder') => {
        if (!currentUser.value?.username) {
            throw new Error('用户未登录')
        }

        isLoading.value = true
        error.value = null

        try {
            // 将 UI 类型保存到描述中
            const descriptionWithIcon = `[icon:${type}]${description}`

            // 1. 在 Dify 创建知识库，统一使用 high_quality 以获得更好的效果
            // 除非是特定的 'economy' 类型请求（目前前端主要传 ui type）
            const dataset = await datasetApi.create({
                name,
                description: descriptionWithIcon,
                indexing_technique: 'high_quality',
                permission: 'only_me',
                embedding_model: 'bge-m3',
                embedding_model_provider: 'openai_api_compatible',
            })

            // 2. 添加用户-知识库映射关系（包括简介）
            await datasetMappingApi.add(currentUser.value.username, dataset.id, description)

            // 3. 更新本地状态
            const newCollection = datasetToCollection(dataset)
            collections.value.push(newCollection)
            userDatasetIds.value.push(dataset.id)

            return newCollection
        } catch (e) {
            error.value = '创建知识库失败'
            console.error('Failed to create collection:', e)
            throw e
        } finally {
            isLoading.value = false
        }
    }

    /**
     * 更新知识库
     */
    const updateCollection = async (id: string, data: { name?: string; description?: string }) => {
        if (!currentUser.value?.username) {
            throw new Error('用户未登录')
        }

        try {
            // 从当前集合获取类型信息，以便保留 icon 前缀
            const currentCol = collections.value.find(c => c.id === id)
            const type = currentCol?.type || 'folder'

            // 构建 Dify 更新数据（name + 带 icon 前缀的 description）
            const difyData: any = {}
            if (data.name) difyData.name = data.name
            if (data.description !== undefined) {
                difyData.description = `[icon:${type}]${data.description}`
            }

            // 1. 更新 Dify 知识库（名称 + 描述）
            const dataset = await datasetApi.update(id, difyData)

            // 2. 更新苍穹映射表的简介
            if (data.description !== undefined) {
                await datasetMappingApi.update(currentUser.value.username, id, data.description)
            }

            // 3. 更新本地状态
            const index = collections.value.findIndex(c => c.id === id)
            if (index !== -1) {
                const updated = datasetToCollection(dataset)
                // 用传入的 description 覆盖（因为 datasetToCollection 会去掉 icon 前缀）
                if (data.description !== undefined) {
                    updated.description = data.description
                }
                collections.value[index] = updated
            }

            if (currentCollection.value?.id === id) {
                const updated = datasetToCollection(dataset)
                if (data.description !== undefined) {
                    updated.description = data.description
                }
                currentCollection.value = updated
            }

            return collections.value[index]
        } catch (e) {
            error.value = '更新知识库失败'
            console.error('Failed to update collection:', e)
            throw e
        }
    }

    /**
     * 删除知识库
     */
    const deleteCollection = async (id: string) => {
        if (!currentUser.value?.username) {
            throw new Error('用户未登录')
        }

        try {
            // 0. 在删除 Dify合集前，先拉取它下面的所有文件并删除对应的苍穹文件明细（释放容量）
            try {
                let page = 1
                let hasMore = true
                while (hasMore) {
                    const result = await documentApi.list(id, page, 100)
                    if (result && result.data && result.data.length > 0) {
                        for (const doc of result.data) {
                            try {
                                // 调用苍穹接口消除文件的容量记录
                                await fileDetailMappingApi.delete(currentUser.value.username, doc.id)

                                // 清理本地空间缓存
                                const fileIdKey = String(doc.id).toLowerCase()
                                fileSizesMap.value.delete(fileIdKey)
                            } catch (err) {
                                console.warn('删除合集时，清除单个文件容量明细失败:', err)
                            }
                        }
                        hasMore = result.has_more
                        page++
                    } else {
                        hasMore = false
                    }
                }
            } catch (e) {
                console.warn('拉取合集内文件进行容量清理失败:', e)
            }

            // 1. 从 Dify 删除知识库
            await datasetApi.delete(id)

            // 2. 删除用户-知识库映射关系
            await datasetMappingApi.delete(currentUser.value.username, id)

            // 3. 更新本地状态
            collections.value = collections.value.filter(c => c.id !== id)
            userDatasetIds.value = userDatasetIds.value.filter(i => i !== id)

            if (currentCollection.value?.id === id) {
                currentCollection.value = null
            }

            // 清理本地合集总大小的缓存
            const colIdKey = String(id).toLowerCase()
            collectionSizesMap.value.delete(colIdKey)
        } catch (e) {
            error.value = '删除知识库失败'
            console.error('Failed to delete collection:', e)
            throw e
        }
    }

    // ============ 文件操作 ============

    /**
     * 获取知识库中的文件列表
     */
    const fetchFiles = async (collectionId: string) => {
        isLoading.value = true
        error.value = null

        try {
            const result = await documentApi.list(collectionId, 1, 100)
            currentFiles.value = result.data.map(doc => {
                const file = documentToFile(doc)
                // 从我们预缓存的大小字典里抓出来
                file.sizeBytes = fileSizesMap.value.get(String(doc.id).toLowerCase()) || 0
                return file
            })
        } catch (e) {
            error.value = '获取文件列表失败'
            console.error('Failed to fetch files:', e)
        } finally {
            isLoading.value = false
        }
    }

    /**
     * 上传文件到知识库
     */
    const uploadFile = async (collectionId: string, file: File) => {
        if (!currentUser.value?.username) {
            throw new Error('用户未登录')
        }

        try {
            // ------------------ 1. 上传前容量检查 ------------------
            const username = currentUser.value.username
            const usedBytes = await fileDetailMappingApi.getTotalUsedBytes(username)
            const MAX_BYTES = 500 * 1024 * 1024 // 500MB

            if (usedBytes + file.size > MAX_BYTES) {
                const usedMB = (usedBytes / (1024 * 1024)).toFixed(2)
                const limitMB = 500
                const errorMsg = `上传失败：您的总空间被限制为 ${limitMB}MB，当前已使用 ${usedMB}MB。空间不足。`
                error.value = errorMsg
                throw new Error(errorMsg)
            }

            // ------------------ 2. 上传文件到 Dify ------------------
            const result = await documentApi.createByFile(collectionId, file)

            // ------------------ 3. 将文件明细同步到苍穹 ------------------
            try {
                await fileDetailMappingApi.add(
                    username,
                    collectionId,
                    result.document.id,
                    file.size
                )
            } catch (mappingError) {
                // 如果明细存储失败，理论上为了保证数据一致性，应该把 Dify 上传的文件也删除掉
                // 但考虑到用户体验和容错，这里仅记录一条错误
                console.error('上传 Dify 成功，但保存到苍穹明细表失败:', mappingError)
                // 可选：取消注释下方代码实现脏数据回滚
                // await documentApi.delete(collectionId, result.document.id);
                // throw new Error('上传同步失败，已回滚');
            }

            // ------------------ 4. 更新前端状态 ------------------
            // 添加到本地列表
            const newFile: FileType = {
                id: result.document.id,
                name: file.name,
                type: getFileTypeFromName(file.name),
                sizeBytes: file.size,
                status: 'indexing',
                createdAt: Date.now(),
            }
            currentFiles.value.unshift(newFile)

            // 更新映射表里的内容，以便其他地方同步
            const fileIdKey = String(result.document.id).toLowerCase()
            const colIdKey = String(collectionId).toLowerCase()
            fileSizesMap.value.set(fileIdKey, file.size)
            collectionSizesMap.value.set(colIdKey, (collectionSizesMap.value.get(colIdKey) || 0) + file.size)

            // 更新集合的文档计数和容量
            const collection = collections.value.find(c => c.id === collectionId)
            if (collection) {
                collection.documentCount++
                collection.sizeBytes = collectionSizesMap.value.get(collectionId)
            }

            return { file: newFile, batch: result.batch }
        } catch (e) {
            // 如果不是我们刚刚手动抛出的拦截错误，则覆盖为统一错误提示
            if (!error.value) {
                error.value = '上传文件失败'
            }
            console.error('Failed to upload file:', e)
            throw e
        }
    }

    /**
     * 删除文件
     */
    const deleteFile = async (collectionId: string, fileId: string) => {
        if (!currentUser.value?.username) {
            throw new Error('用户未登录')
        }

        try {
            // 1. 删除 Dify 中的文件
            await documentApi.delete(collectionId, fileId)

            // 2. 删除苍穹明细中的记录，释放空间
            try {
                await fileDetailMappingApi.delete(currentUser.value.username, fileId)
            } catch (mappingError) {
                console.error('删除 Dify 成功，但删除苍穹明细表失败:', mappingError)
                // 仅打日志，防止阻断前端状态的更新
            }

            // 3. 更新前端状态
            currentFiles.value = currentFiles.value.filter(f => f.id !== fileId)

            // 实时扣除容量
            const fileIdKey = String(fileId).toLowerCase()
            const colIdKey = String(collectionId).toLowerCase()
            const removedSize = fileSizesMap.value.get(fileIdKey) || 0
            fileSizesMap.value.delete(fileIdKey)
            if (collectionSizesMap.value.has(colIdKey)) {
                const colSize = Math.max(0, (collectionSizesMap.value.get(colIdKey) || 0) - removedSize)
                collectionSizesMap.value.set(colIdKey, colSize)
            }

            // 更新集合的文档计数和容量
            const collection = collections.value.find(c => c.id === collectionId)
            if (collection) {
                collection.documentCount = Math.max(0, collection.documentCount - 1)
                collection.sizeBytes = collectionSizesMap.value.get(String(collectionId).toLowerCase())
            }
        } catch (e) {
            error.value = '删除文件失败'
            console.error('Failed to delete file:', e)
            throw e
        }
    }

    // ============ 检索操作 ============

    /**
     * 在知识库中搜索
     */
    const searchKnowledge = async (query: string, collectionIds?: string[]) => {
        const idsToSearch = collectionIds || userDatasetIds.value

        if (idsToSearch.length === 0) {
            return []
        }

        try {
            const results = await retrieveApi.searchMultiple(idsToSearch, query)
            return results
        } catch (e) {
            console.error('Failed to search knowledge:', e)
            throw e
        }
    }

    // ============ 进入/退出集合 ============

    const enterCollection = async (collection: CollectionType) => {
        currentCollection.value = collection
        await fetchFiles(collection.id)
    }

    const exitCollection = () => {
        currentCollection.value = null
        currentFiles.value = []
    }

    // ============ 监听登录状态 ============

    watch(isLoggedIn, (loggedIn) => {
        if (loggedIn) {
            fetchCollections()
        } else {
            collections.value = []
            currentCollection.value = null
            currentFiles.value = []
            userDatasetIds.value = []
        }
    })

    return {
        // 状态
        collections,
        currentCollection,
        currentFiles,
        isLoading,
        error,

        // 合集操作
        fetchCollections,
        createCollection,
        updateCollection,
        deleteCollection,

        // 文件操作
        fetchFiles,
        uploadFile,
        deleteFile,

        // 检索
        searchKnowledge,

        // 导航
        enterCollection,
        exitCollection,
    }
}
