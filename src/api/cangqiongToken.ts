/**
 * 苍穹系统 AccessToken 获取工具
 * 封装了获取 appToken 和 accessToken 的完整流程，支持token缓存
 */

// 环境配置
const BASE_URL_TEST = "http://10.24.203.33/cangqiong-api"  // 通过 Dify Nginx 代理访问测试环境
const BASE_URL_PRODUCT = "http://10.24.206.172:6888"              // 苍穹正式环境

// Token缓存
interface TokenCache {
    accessToken: string | null
    appToken: string | null
    accessTokenExpiry: number | null
    appTokenExpiry: number | null
}

// 默认token有效期（毫秒）- 30分钟
const TOKEN_EXPIRY_TIME = 30 * 60 * 1000

class CangqiongTokenUtil {
    private currentEnv: 'test' | 'product' = 'test'  // 默认使用测试环境
    private tokenCache: TokenCache = {
        accessToken: null,
        appToken: null,
        accessTokenExpiry: null,
        appTokenExpiry: null
    }

    /**
     * 获取当前环境的BASE_URL
     */
    get BASE_URL(): string {
        return this.currentEnv === 'product' ? BASE_URL_PRODUCT : BASE_URL_TEST
    }

    get APP_TOKEN_URL(): string {
        return `${this.BASE_URL}/ierp/api/getAppToken.do`
    }

    get LOGIN_URL(): string {
        return `${this.BASE_URL}/ierp/api/login.do`
    }

    /**
     * 设置环境
     */
    setEnvironment(env: 'test' | 'product'): void {
        this.currentEnv = env
        this.clearTokenCache()
    }

    /**
     * 核心方法：获取 accessToken（带缓存）
     */
    async getAccessToken(forceRefresh = false): Promise<string> {
        try {
            // 检查缓存是否有效
            if (!forceRefresh && this.isAccessTokenValid()) {
                console.log(`使用缓存的 accessToken (${this.currentEnv}环境)`)
                return this.tokenCache.accessToken!
            }

            console.log(`获取新的 accessToken (${this.currentEnv}环境)`)

            // 1. 获取 appToken
            const appToken = await this.getAppToken(forceRefresh)
            if (!appToken) {
                throw new Error("获取 appToken 失败")
            }

            // 2. 使用 appToken 获取 accessToken
            const accessToken = await this.getAccessTokenByAppToken(appToken)
            if (!accessToken) {
                throw new Error("获取 accessToken 失败")
            }

            // 3. 缓存 accessToken
            this.cacheAccessToken(accessToken)

            return accessToken
        } catch (error) {
            console.error("获取 accessToken 异常：", error)
            throw error
        }
    }

    /**
     * 获取 appToken（带缓存）
     */
    async getAppToken(forceRefresh = false): Promise<string | null> {
        if (!forceRefresh && this.isAppTokenValid()) {
            console.log(`使用缓存的 appToken (${this.currentEnv}环境)`)
            return this.tokenCache.appToken
        }

        console.log(`获取新的 appToken (${this.currentEnv}环境)`)

        const payload = this.getAppTokenPayload()
        const response = await this.sendPostRequest(this.APP_TOKEN_URL, payload)
        const appToken = this.extractValueFromJson(response, "app_token")

        if (appToken) {
            this.cacheAppToken(appToken)
        }

        return appToken
    }

    /**
     * 获取 appToken 请求参数（根据环境）
     */
    private getAppTokenPayload(): Record<string, string> {
        if (this.currentEnv === 'test') {
            return {
                appId: "EAS_ESB_get_cupplier",
                appSecret: "SDADmcas4323.dsad",
                tenantid: "crrc",
                accountId: "956599844649042944"
            }
        } else {
            return {
                appId: "EAS_ESB_get_cupplier",
                appSecret: "YwhCyz???1999123456",
                tenantid: "crrc",
                accountId: "1505075532050466816"
            }
        }
    }

    /**
     * 使用 appToken 获取 accessToken
     */
    private async getAccessTokenByAppToken(appToken: string): Promise<string | null> {
        const payload = this.getLoginPayload(appToken)
        const response = await this.sendPostRequest(this.LOGIN_URL, payload)
        return this.extractValueFromJson(response, "access_token")
    }

    /**
     * 获取登录请求参数（根据环境）
     */
    private getLoginPayload(appToken: string): Record<string, string> {
        if (this.currentEnv === 'test') {
            return {
                user: "18046865923",
                usertype: "Mobile",
                apptoken: appToken,
                tenantid: "crrc",
                accountId: "956599844649042944",
                language: "zh_CN"
            }
        } else {
            return {
                user: "18046865923",
                usertype: "Mobile",
                apptoken: appToken,
                tenantid: "crrc",
                accountId: "1505075532050466816",
                language: "zh_CN"
            }
        }
    }

    /**
     * 发送需要认证的POST请求
     */
    async sendAuthenticatedRequest<T = any>(url: string, payload: any): Promise<T> {
        try {
            const accessToken = await this.getAccessToken()
            const response = await this.sendPostRequest(url, payload, accessToken)

            try {
                return JSON.parse(response)
            } catch {
                return response as T
            }
        } catch (error) {
            console.error(`发送认证请求到 ${url} 失败：`, error)
            throw error
        }
    }

    /**
     * 发送 POST 请求
     */
    private async sendPostRequest(url: string, payload: any, accessToken?: string): Promise<string> {
        // 获取当前环境对应的 accountId
        const accountId = this.currentEnv === 'test' ? '956599844649042944' : '1505075532050466816'

        const headers: Record<string, string> = {
            "Content-Type": "application/json; charset=UTF-8",
            "kdcdc": accountId,  // 显式设置数据中心ID，覆盖宿主环境注入的值
        }

        if (accessToken) {
            headers.accesstoken = accessToken
        }

        try {
            const response = await fetch(url, {
                method: "POST",
                headers: headers,
                body: JSON.stringify(payload),
                credentials: "omit"  // 不发送宿主环境的 cookie，避免干扰
            })

            if (!response.ok) {
                throw new Error(`请求失败：${response.status} ${response.statusText}`)
            }

            return await response.text()
        } catch (error) {
            console.error(`发送 POST 请求到 ${url} 异常：`, error)
            throw error
        }
    }

    /**
     * 从 JSON 字符串中提取指定字段的值
     * 支持从嵌套的 data 对象中提取
     */
    private extractValueFromJson(jsonString: string, key: string): string | null {
        try {
            const json = JSON.parse(jsonString)
            // 优先从 data 对象中提取（苍穹API的响应格式）
            if (json.data && json.data[key] !== undefined) {
                return json.data[key]
            }
            // 兼容直接从根对象提取
            return json[key] || null
        } catch {
            console.warn("使用正则表达式提取 JSON 字段值")
            const pattern = new RegExp(`"${key}"\\s*:\\s*"([^"]*)"`)
            const match = jsonString.match(pattern)
            return match ? match[1] : null
        }
    }

    /**
     * 检查 accessToken 是否有效
     */
    private isAccessTokenValid(): boolean {
        return !!(this.tokenCache.accessToken &&
            this.tokenCache.accessTokenExpiry &&
            Date.now() < this.tokenCache.accessTokenExpiry)
    }

    /**
     * 检查 appToken 是否有效
     */
    private isAppTokenValid(): boolean {
        return !!(this.tokenCache.appToken &&
            this.tokenCache.appTokenExpiry &&
            Date.now() < this.tokenCache.appTokenExpiry)
    }

    /**
     * 缓存 accessToken
     */
    private cacheAccessToken(accessToken: string): void {
        this.tokenCache.accessToken = accessToken
        this.tokenCache.accessTokenExpiry = Date.now() + TOKEN_EXPIRY_TIME
    }

    /**
     * 缓存 appToken
     */
    private cacheAppToken(appToken: string): void {
        this.tokenCache.appToken = appToken
        this.tokenCache.appTokenExpiry = Date.now() + TOKEN_EXPIRY_TIME
    }

    /**
     * 清空token缓存
     */
    clearTokenCache(): void {
        this.tokenCache = {
            accessToken: null,
            appToken: null,
            accessTokenExpiry: null,
            appTokenExpiry: null
        }
    }

    /**
     * 获取当前缓存状态（用于调试）
     */
    getCacheStatus() {
        return {
            hasAccessToken: !!this.tokenCache.accessToken,
            hasAppToken: !!this.tokenCache.appToken,
            accessTokenValid: this.isAccessTokenValid(),
            appTokenValid: this.isAppTokenValid(),
            currentEnv: this.currentEnv
        }
    }
}

// 创建单例实例
export const cangqiongTokenUtil = new CangqiongTokenUtil()

// 导出类（支持创建新实例）
export { CangqiongTokenUtil }
