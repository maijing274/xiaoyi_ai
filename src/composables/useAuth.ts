import { ref, computed } from 'vue'
import { authApi, type LoginResponse } from '@/api/auth'

export interface User {
    username: string
    name?: string
}

// 单例状态 - 跨组件共享
const currentUser = ref<User | null>(null)

export function useAuth() {
    const isLoggedIn = computed(() => !!currentUser.value)
    const isLoading = ref(false)
    const error = ref<string | null>(null)

    /**
     * 从 localStorage 恢复登录状态
     */
    const restoreSession = () => {
        try {
            const saved = localStorage.getItem('xiaoyi_current_user')
            if (saved) {
                currentUser.value = JSON.parse(saved)
            }
        } catch (e) {
            console.error('Failed to restore session:', e)
            localStorage.removeItem('xiaoyi_current_user')
        }
    }

    /**
     * 用户登录
     */
    const login = async (username: string, password: string): Promise<{ success: boolean; message?: string }> => {
        isLoading.value = true
        error.value = null

        try {
            const result: LoginResponse = await authApi.login({ username, password })

            // 根据实际 API 响应格式判断是否成功
            // 这里假设成功时返回 data 字段，或者 success 为 true
            const isSuccess = result.success === true ||
                result.code === 0 ||
                result.code === 200 ||
                !!result.data

            if (isSuccess) {
                const user: User = {
                    username: result.data?.username || username,
                    name: result.data?.name
                }
                currentUser.value = user
                localStorage.setItem('xiaoyi_current_user', JSON.stringify(user))
                return { success: true }
            } else {
                const message = result.message || '用户名或密码错误'
                error.value = message
                return { success: false, message }
            }
        } catch (e) {
            const message = '登录失败，请稍后重试'
            error.value = message
            return { success: false, message }
        } finally {
            isLoading.value = false
        }
    }

    /**
     * 用户登出
     */
    const logout = () => {
        currentUser.value = null
        localStorage.removeItem('xiaoyi_current_user')
    }

    return {
        currentUser,
        isLoggedIn,
        isLoading,
        error,
        restoreSession,
        login,
        logout
    }
}
