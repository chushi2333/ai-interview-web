import { env } from '@/shared/config/env'
import { request } from '@/shared/lib/request'
import { useAuthStore } from '@/shared/store/auth-store'
import type { ApiResponse } from '@/shared/types/api'
import type { UserProfile } from '@/shared/types/domain'

function preserveLargeIntegerIds(jsonText: string) {
  return jsonText.replace(/("(?:id|user_id|userId)"\s*:\s*)(\d{16,})/g, '$1"$2"')
}

function normalizeUserProfile(input: Record<string, unknown>): UserProfile {
  return {
    id: String(input.id),
    nickname: typeof input.nickname === 'string' ? input.nickname : null,
    avatar: typeof input.avatar === 'string' ? input.avatar : null,
    phone: typeof input.phone === 'string' ? input.phone : null,
    joinTime: typeof input.join_time === 'string' ? input.join_time : typeof input.joinTime === 'string' ? input.joinTime : null,
    roles: typeof input.roles === 'number' ? input.roles : Number(input.roles ?? 0),
  }
}

// multipart/form-data 不能手动写 Content-Type，否则浏览器不会自动带 boundary。
// 当前通用 request 会在存在 body 时默认加 application/json，所以头像上传单独保留一个 fetch 实现。
export async function uploadUserAvatarMultipart(image: File) {
  const formData = new FormData()
  formData.append('image', image)

  const url = env.apiBaseUrl
    ? new URL('/api/user/avatar/upload', env.apiBaseUrl).toString()
    : '/api/user/avatar/upload'
  const token = useAuthStore.getState().token
  const response = await fetch(url, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  })
  const responseText = await response.text()
  const payload = responseText
    ? (JSON.parse(preserveLargeIntegerIds(responseText)) as ApiResponse<Record<string, unknown>>)
    : null

  if (!response.ok || !payload || payload.code !== 0) {
    throw new Error(payload?.message || `Request failed with status ${response.status}`)
  }

  return normalizeUserProfile(payload.data)
}

export function getCurrentUserProfile() {
  return request<UserProfile>('/api/user/me')
}

export function updateUserProfile(payload: { nickname: string }) {
  return request<UserProfile>('/api/user/profile', {
    method: 'PUT',
    body: JSON.stringify({
      nickname: payload.nickname,
    }),
  })
}

export function updateUserPassword(payload: { oldPassword?: string; newPassword: string }) {
  return request<void>('/api/user/password', {
    method: 'PUT',
    body: JSON.stringify({
      old_password: payload.oldPassword,
      new_password: payload.newPassword,
    }),
  })
}

export function getUserAvatarUrl(filename: string) {
  const avatarPath = `/api/user/avatar/${encodeURIComponent(filename)}`
  return env.apiBaseUrl ? new URL(avatarPath, env.apiBaseUrl).toString() : avatarPath
}
