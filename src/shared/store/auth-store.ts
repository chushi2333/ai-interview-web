import { create } from 'zustand'

import type { UserProfile } from '@/shared/types/domain'

type AuthState = {
  token: string | null
  profile: UserProfile | null
  setToken: (token: string | null) => void
  setProfile: (profile: UserProfile | null) => void
  logout: () => void
}

// 这里先用 zustand 存登录态。
// 当前只需要一个很轻的全局状态容器，不需要一开始就上 Redux。
const TOKEN_STORAGE_KEY = 'ai-interview-web-token'
const PROFILE_STORAGE_KEY = 'ai-interview-web-profile'

function loadStoredProfile() {
  const storedProfile = localStorage.getItem(PROFILE_STORAGE_KEY)
  if (!storedProfile) {
    return null
  }

  try {
    return JSON.parse(storedProfile) as UserProfile
  } catch {
    localStorage.removeItem(PROFILE_STORAGE_KEY)
    return null
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  // 页面刷新后优先从 localStorage 恢复 token，
  // 这样调后端接口时不会每刷新一次就重新登录。
  token: localStorage.getItem(TOKEN_STORAGE_KEY),
  profile: loadStoredProfile(),
  setToken: (token) => {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token)
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY)
    }
    set({ token })
  },
  setProfile: (profile) => {
    if (profile) {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile))
    } else {
      localStorage.removeItem(PROFILE_STORAGE_KEY)
    }
    set({ profile })
  },
  logout: () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    localStorage.removeItem(PROFILE_STORAGE_KEY)
    set({ token: null, profile: null })
  },
}))
