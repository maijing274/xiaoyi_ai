// Dify API 配置
export const DIFY_CONFIG = {
    // Dify 服务器地址
    baseUrl: 'http://10.24.203.33/v1',

    // Dify API Key
    apiKey: 'dataset-vJhaEMly0Mqp3ZUnXbUCfgjq',
}

/**
 * 设置 Dify API Key
 */
export const setDifyApiKey = (key: string) => {
    DIFY_CONFIG.apiKey = key
}

/**
 * 获取认证头
 */
export const getDifyAuthHeaders = () => ({
    'Authorization': `Bearer ${DIFY_CONFIG.apiKey}`,
    'Content-Type': 'application/json',
})

/**
 * 获取文件上传认证头
 */
export const getDifyUploadHeaders = () => ({
    'Authorization': `Bearer ${DIFY_CONFIG.apiKey}`,
})
