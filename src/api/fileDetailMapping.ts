// 用户-文件大小明细映射 API
// 用于存储和查询用户在知识库中上传的文件明细及容量管理
// 需要苍穹平台 accessToken 认证

import { cangqiongTokenUtil } from './cangqiongToken'

// API 可能会切换环境，这里使用传入的动态基础路径
const getBaseUrl = () => `${cangqiongTokenUtil.BASE_URL}/ierp/kapi/v2/crrc/crrc_aixiaoyi/crrc_filedetailxiaochi`

// ============ 类型定义 ============

export interface FileDetailMapping {
    crrc_ids: string      // 用户工号
    crrc_dateid: string   // Dify 知识库 ID
    crrc_fileid: string   // 文件ID(文档ID)
    crrc_filesize: number // 文件大小(Bytes)
    billno?: string       // 单据编号
}

export interface AddFileDetailRequest {
    data: Array<{
        billno: string
        crrc_ids: string
        crrc_dateid: string
        crrc_fileid: string
        crrc_filesize: number
    }>
}

export interface AddFileDetailResponse {
    status: boolean
    errorCode: string
    message: string | null
    data: any
}

export interface GetCapacityRequest {
    data: {
        crrc_fileid?: string // 可选
        crrc_ids: string
    }
    pageSize?: number
    pageNo?: number
}

export interface GetCapacityResponse {
    status: boolean
    errorCode: string
    message: string | null
    data: {
        rows: FileDetailMapping[]
        totalCount: number
        pageNo: number
        pageSize: number
        lastPage: boolean
    }
}

export interface DeleteFileDetailRequest {
    data: {
        crrc_ids: string
        crrc_fileid: string
    }
}

export interface DeleteFileDetailResponse {
    status: boolean
    errorCode: string
    message: string | null
    data?: any
}

// ============ API 方法 ============

export const fileDetailMappingApi = {
    /**
     * 添加文件明细记录（上传文件成功后调用）
     * @param userId 用户工号
     * @param datasetId Dify 知识库 ID
     * @param fileId Dify 文件(文档) ID
     * @param fileSize 文件大小（字节）
     */
    add: async (userId: string, datasetId: string, fileId: string, fileSize: number): Promise<AddFileDetailResponse> => {
        const billno = `FD${Date.now()}` // 使用时间戳生成单据编号

        try {
            const dataItem = {
                billno: billno,
                crrc_ids: userId,
                crrc_dateid: datasetId,
                crrc_fileid: fileId,
                crrc_filesize: fileSize
            }

            const response = await cangqiongTokenUtil.sendAuthenticatedRequest<AddFileDetailResponse>(
                `${getBaseUrl()}/addxiaochifile`,
                {
                    data: [dataItem]
                } as AddFileDetailRequest
            )

            return response
        } catch (error) {
            console.error('Add file detail error:', error)
            throw error
        }
    },

    /**
     * 删除文件明细记录（释放空间用）
     * @param userId 用户工号
     * @param fileId Dify 文件(文档) ID
     */
    delete: async (userId: string, fileId: string): Promise<DeleteFileDetailResponse> => {
        try {
            const response = await cangqiongTokenUtil.sendAuthenticatedRequest<DeleteFileDetailResponse>(
                `${getBaseUrl()}/delxiaochifile`,
                {
                    data: {
                        crrc_ids: userId,
                        crrc_fileid: fileId
                    }
                } as DeleteFileDetailRequest
            )

            return response
        } catch (error) {
            console.error('Delete file detail error:', error)
            throw error
        }
    },

    /**
     * 获取用户及其文件的容量明细（前端统计用）
     * @param userId 用户工号
     * @param pageNo 页码
     * @param pageSize 每页条数
     */
    find: async (userId: string, pageNo = 1, pageSize = 100): Promise<GetCapacityResponse> => {
        try {
            const response = await cangqiongTokenUtil.sendAuthenticatedRequest<GetCapacityResponse>(
                `${getBaseUrl()}/getcapacityxiaochifle`, // 严格照抄给的接口：getcapacityxiaochifle
                {
                    data: { crrc_ids: userId },
                    pageNo,
                    pageSize
                } as GetCapacityRequest
            )

            return response
        } catch (error) {
            console.error('Get file capacity error:', error)
            throw error
        }
    },

    /**
     * [前端封装] 获取用户当前所有的已用空间(Bytes)总和
     * 自动处理分页逻辑，把每一条文件记录大小加起来
     * @param userId 用户工号
     */
    getTotalUsedBytes: async (userId: string): Promise<number> => {
        let totalBytes = 0
        let pageNo = 1
        const pageSize = 100
        let hasMore = true

        while (hasMore) {
            try {
                const response = await fileDetailMappingApi.find(userId, pageNo, pageSize)

                if (response.status && response.data?.rows) {
                    const rows = response.data.rows

                    // 将本页所有记录的文件大小累加
                    rows.forEach(row => {
                        if (row.crrc_filesize) {
                            totalBytes += Number(row.crrc_filesize)
                        }
                    })

                    // 判断是否还有下一页
                    hasMore = !response.data.lastPage
                    pageNo++
                } else {
                    hasMore = false
                }
            } catch (error) {
                console.error('Failed to sum up total used bytes:', error)
                // 发生错误时跳出循环
                break
            }
        }

        return totalBytes
    }
}
