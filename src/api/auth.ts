// LDAP 认证 API
// 该接口仅在苍穹测试环境注册，通过 10.24.203.33 Nginx 代理访问
import { cangqiongTokenUtil } from './cangqiongToken'

// 通过 Nginx 代理访问苍穹测试环境的 LDAP 认证接口
const AUTH_URL = 'http://10.24.203.33/cangqiong-api/ierp/kapi/v2/crrc/crrc_itsm/ldap/authenticate'

export interface LoginRequest {
    username: string
    password: string
}

export interface LoginResponse {
    success?: boolean
    code?: number
    message?: string
    data?: {
        username: string
        name?: string
        [key: string]: any
    }
}

export const authApi = {
    /**
     * LDAP 登录验证（走苍穹测试环境）
     */
    login: async (data: LoginRequest): Promise<LoginResponse> => {
        try {
            const headers: Record<string, string> = {
                'Content-Type': 'application/json',
            }

            try {
                // 使用测试环境获取 token（LDAP 接口在测试环境）
                cangqiongTokenUtil.setEnvironment('test')
                const accessToken = await cangqiongTokenUtil.getAccessToken()
                headers['accesstoken'] = accessToken
            } catch (tokenError) {
                console.error('获取苍穹 accessToken 失败:', tokenError)
                return { success: false, message: '系统认证初始化失败，请稍后重试' }
            }

            const response = await fetch(AUTH_URL, {
                method: 'POST',
                headers,
                body: JSON.stringify(data),
                credentials: 'omit',
            })

            let result
            try {
                result = await response.json()
            } catch (e) {
                // Ignore json parse error
            }

            if (!response.ok) {
                console.error('Login failed:', response.status, result)
                const msg = result?.message || result?.description || `请求失败 (${response.status})`
                return { success: false, message: msg }
            }

            return result
        } catch (error) {
            console.error('Login error:', error)
            return { success: false, message: '登录请求失败，请检查网络连接' }
        }
    }
}


