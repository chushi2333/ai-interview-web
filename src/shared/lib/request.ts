import { env } from '@/shared/config/env'
import { useAuthStore } from '@/shared/store/auth-store'
import type { ApiResponse } from '@/shared/types/api'

type RequestOptions = RequestInit & {
  query?: Record<string, string | number | boolean | undefined | null>
}

export class ApiError<T = unknown> extends Error {
  code?: number
  data?: T
  status: number

  constructor(message: string, options: { code?: number; data?: T; status: number }) {
    super(message)
    this.name = 'ApiError'
    this.code = options.code
    this.data = options.data
    this.status = options.status
  }
}

function toCamelCase(value: string) {
  return value.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase())
}

const idLikeKeys = new Set(['id', 'userId', 'questionId', 'questionBankId', 'selfTestId', 'recordId'])
const AUTH_UNAUTHORIZED_EVENT = 'auth:unauthorized'
let unauthorizedHandled = false

function normalizeResponseData<T>(input: unknown): T {
  if (Array.isArray(input)) {
    return input.map((item) => normalizeResponseData(item)) as T
  }

  if (input && typeof input === 'object') {
    return Object.entries(input as Record<string, unknown>).reduce<Record<string, unknown>>(
      (result, [key, value]) => {
        // 后端全局是 snake_case，这里统一转成前端更自然的 camelCase。
        // 这样页面层和类型定义就不用每次自己手动适配字段名。
        const normalizedKey = toCamelCase(key)
        const normalizedValue = normalizeResponseData(value)

        // 后端使用雪花 ID，数值会超过 JS 安全整数。前端统一把业务 ID 当字符串处理，
        // 避免 JSON.parse 后精度丢失，导致跳转和详情查询拿到错误 ID。
        result[normalizedKey] =
          idLikeKeys.has(normalizedKey) && (typeof normalizedValue === 'number' || typeof normalizedValue === 'string')
            ? String(normalizedValue)
            : normalizedValue
        return result
      },
      {},
    ) as T
  }

  return input as T
}

function preserveLargeIntegerIds(jsonText: string) {
  return jsonText.replace(/("(?:id|user_id|userId|question_id|questionId|question_bank_id|questionBankId|self_test_id|selfTestId|record_id|recordId)"\s*:\s*)(\d{16,})/g, '$1"$2"')
}

function handleUnauthorized(path: string) {
  const authStore = useAuthStore.getState()
  const isLoginRequest = path.includes('/api/auth/')

  if (!isLoginRequest && authStore.token && !unauthorizedHandled) {
    unauthorizedHandled = true
    authStore.logout()
    window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT))
  }
}

export function resetUnauthorizedState() {
  unauthorizedHandled = false
}

export function listenUnauthorized(handler: () => void) {
  window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handler)
  return () => window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handler)
}

// 这里不用 axios，按你的要求直接用 fetch。
// 这样你后面学起来会更直接，也更容易看懂浏览器原生请求到底是怎么发出去的。
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { query, headers, ...restOptions } = options

  // 这里同时兼容两种场景：
  // 1. 本地开发：env.apiBaseUrl 为空，直接走 Vite 代理，用相对路径 /api/...
  // 2. 独立部署：env.apiBaseUrl 是完整域名，例如 http://localhost:8080
  const url = env.apiBaseUrl
    ? new URL(path, env.apiBaseUrl)
    : new URL(path, window.location.origin)

  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        url.searchParams.set(key, String(value))
      }
    })
  }

  const token = useAuthStore.getState().token
  const requestUrl = env.apiBaseUrl ? url.toString() : `${url.pathname}${url.search}`

  const response = await fetch(requestUrl, {
    ...restOptions,
    headers: {
      ...(restOptions.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  })

  // 后端统一返回 Response<T>，即使状态码不是 200，很多时候 body 里也 still 有 message。
  // 所以这里先尽量解析 JSON，再决定抛什么错误。这样前端提示就不会只剩一个“400”。
  const responseText = await response.text()
  let payload: ApiResponse<unknown> | null = null

  if (responseText) {
    try {
      payload = JSON.parse(preserveLargeIntegerIds(responseText)) as ApiResponse<unknown>
    } catch {
      payload = null
    }
  }

  if (!response.ok) {
    if (response.status === 401) {
      handleUnauthorized(path)
    }

    throw new ApiError(payload?.message || `Request failed with status ${response.status}`, {
      code: payload?.code,
      data: normalizeResponseData(payload?.data),
      status: response.status,
    })
  }

  if (!payload) {
    throw new Error('Invalid server response')
  }

  // 你的后端统一用了 Response<T> 结构。
  // 这里集中处理 code / message，页面层就不用每次自己拆了。
  if (payload.code !== 0) {
    throw new ApiError(payload.message || 'Request failed', {
      code: payload.code,
      data: normalizeResponseData(payload.data),
      status: response.status,
    })
  }

  return normalizeResponseData<T>(payload.data)
}
