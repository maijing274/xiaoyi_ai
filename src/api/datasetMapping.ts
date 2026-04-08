// 用户-知识库映射 API
// 用于存储和查询用户与Dify知识库的关联关系
// 需要苍穹平台 accessToken 认证

import { cangqiongTokenUtil } from './cangqiongToken'

const getBaseUrl = () => `${cangqiongTokenUtil.BASE_URL}/ierp/kapi/v2/crrc/crrc_aixiaoyi/crrc_xiaochi`

// ============ 类型定义 ============

export interface DatasetMapping {
    crrc_ids: string      // 用户工号
    crrc_dateid: string   // Dify 知识库 ID
    crrc_collections?: string // 合集简介
    billno?: string       // 单据编号
    createtime?: string   // 创建时间
    modifytime?: string   // 修改时间
}

export interface AddMappingRequest {
    data: Array<{
        crrc_ids: string
        billno: string
        crrc_dateid: string
        crrc_collections?: string
    }>
}

export interface AddMappingResponse {
    status: boolean
    errorCode: string
    message: string | null
    data: {
        successCount: string
        failCount: string
        result: Array<{
            billIndex: number
            billStatus: boolean
            id: string
            number: string
            type: string
            errors: any[]
        }>
    }
}

export interface FindMappingRequest {
    data: {
        crrc_ids: string
    }
    pageSize: number
    pageNo: number
}

export interface FindMappingResponse {
    status: boolean
    errorCode: string
    message: string | null
    data: {
        rows: DatasetMapping[]
        totalCount: number
        pageNo: number
        pageSize: number
        lastPage: boolean
    }
}

export interface DeleteMappingRequest {
    data: {
        crrc_ids: string
        crrc_dateid: string
    }
}

export interface DeleteMappingResponse {
    status: boolean
    errorCode: string
    message: string | null
    data?: {
        successCount: string
        failCount: string
        totalCount: string
    }
}

// ============ API 方法 ============

export const datasetMappingApi = {
    /**
     * 添加用户-知识库映射
     * @param userId 用户工号
     * @param datasetId Dify 知识库 ID
     * @param description 合集简介 (可选)
     */
    add: async (userId: string, datasetId: string, description?: string): Promise<AddMappingResponse> => {
        const billno = `DS${Date.now()}` // 使用时间戳生成单据编号

        try {
            const dataItem: any = {
                crrc_ids: userId,
                billno: billno,
                crrc_dateid: datasetId
            }
            if (description) {
                dataItem.crrc_collections = description
            }

            const response = await cangqiongTokenUtil.sendAuthenticatedRequest<AddMappingResponse>(
                `${getBaseUrl()}/addxiaochi`,
                {
                    data: [dataItem]
                } as AddMappingRequest
            )

            return response
        } catch (error) {
            console.error('Add mapping error:', error)
            throw error
        }
    },

    /**
     * 查询用户的所有知识库映射
     * @param userId 用户工号
     * @param pageNo 页码，默认1
     * @param pageSize 每页数量，默认100
     */
    find: async (userId: string, pageNo = 1, pageSize = 100): Promise<FindMappingResponse> => {
        try {
            const response = await cangqiongTokenUtil.sendAuthenticatedRequest<FindMappingResponse>(
                `${getBaseUrl()}/findxiaochi`,
                {
                    data: { crrc_ids: userId },
                    pageNo,
                    pageSize
                } as FindMappingRequest
            )

            return response
        } catch (error) {
            console.error('Find mapping error:', error)
            throw error
        }
    },

    /**
     * 删除用户-知识库映射
     * @param userId 用户工号
     * @param datasetId Dify 知识库 ID
     */
    delete: async (userId: string, datasetId: string): Promise<DeleteMappingResponse> => {
        try {
            const response = await cangqiongTokenUtil.sendAuthenticatedRequest<DeleteMappingResponse>(
                `${getBaseUrl()}/delxiaochi`,
                {
                    data: {
                        crrc_ids: userId,
                        crrc_dateid: datasetId
                    }
                } as DeleteMappingRequest
            )

            return response
        } catch (error) {
            console.error('Delete mapping error:', error)
            throw error
        }
    },

    /**
     * 更新用户-知识库映射的简介
     * 由于苍穹平台没有直接更新接口，采用删除+重新添加的方式
     * @param userId 用户工号
     * @param datasetId Dify 知识库 ID
     * @param description 新的合集简介
     */
    update: async (userId: string, datasetId: string, description?: string): Promise<AddMappingResponse> => {
        try {
            // 1. 删除旧映射
            await datasetMappingApi.delete(userId, datasetId)

            // 2. 重新添加映射（带新的简介）
            const result = await datasetMappingApi.add(userId, datasetId, description)

            return result
        } catch (error) {
            console.error('Update mapping error:', error)
            throw error
        }
    },

    /**
     * 获取用户的所有知识库ID列表
     * @param userId 用户工号
     * @returns 知识库ID数组
     */
    getDatasetIds: async (userId: string): Promise<string[]> => {
        try {
            const result = await datasetMappingApi.find(userId)
            if (result.status && result.data?.rows) {
                // 去重返回
                const ids = result.data.rows.map(row => row.crrc_dateid)
                return [...new Set(ids)]
            }
            return []
        } catch (error) {
            console.error('Get dataset IDs error:', error)
            return []
        }
    }
}
