import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  BookOutlined,
  CompassOutlined,
  HeartOutlined,
  LogoutOutlined,
  SearchOutlined,
  SettingOutlined,
  TrophyOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { App as AntdApp, Avatar, Badge, Button, Dropdown, Layout, Menu, Space, Typography } from 'antd'
import { createBrowserRouter, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'

import { queryClient } from '@/app/providers'
import { getUserAvatarUrl, uploadUserAvatarMultipart } from '@/shared/api/user'
import { parseUserIdFromToken } from '@/shared/lib/auth'
import { listenUnauthorized, resetUnauthorizedState } from '@/shared/lib/request'
import { buildLoginPath } from '@/shared/lib/redirect'
import { useAuthStore } from '@/shared/store/auth-store'

const DashboardPage = lazy(() => import('@/pages/dashboard/page').then((module) => ({ default: module.DashboardPage })))
const LandingPage = lazy(() => import('@/pages/landing/page').then((module) => ({ default: module.LandingPage })))
const LoginPage = lazy(() => import('@/pages/login/page').then((module) => ({ default: module.LoginPage })))
const ProfilePage = lazy(() => import('@/pages/profile/page').then((module) => ({ default: module.ProfilePage })))
const QuestionBankDetailPage = lazy(() =>
  import('@/pages/question-bank-detail/page').then((module) => ({ default: module.QuestionBankDetailPage })),
)
const QuestionBanksPage = lazy(() => import('@/pages/question-banks/page').then((module) => ({ default: module.QuestionBanksPage })))
const QuestionDetailPage = lazy(() => import('@/pages/question-detail/page').then((module) => ({ default: module.QuestionDetailPage })))
const SearchPage = lazy(() => import('@/pages/search/page').then((module) => ({ default: module.SearchPage })))
const StudyPage = lazy(() => import('@/pages/study/page').then((module) => ({ default: module.StudyPage })))

const navigationItems = [
  { key: '/', label: '首页' },
  { key: '/question-banks', icon: <BookOutlined />, label: '题库' },
  { key: '/search', icon: <SearchOutlined />, label: '搜题' },
  { key: '/learn', icon: <CompassOutlined />, label: '开始刷题' },
  { key: '/archive', icon: <TrophyOutlined />, label: '学习档案' },
  { key: '/favorites', icon: <HeartOutlined />, label: '收藏' },
]

type AppShellProps = {
  publicMode?: boolean
}

function PageLoading() {
  return (
    <div className="route-loading">
      <span />
      <Typography.Text>页面加载中...</Typography.Text>
    </div>
  )
}

function LazyPage({ children }: { children: ReactNode }) {
  return <Suspense fallback={<PageLoading />}>{children}</Suspense>
}

function resolveSelectedKey(pathname: string) {
  if (pathname === '/') {
    return '/'
  }

  if (pathname.startsWith('/question-banks') || pathname.startsWith('/questions/')) {
    return '/question-banks'
  }

  if (pathname.startsWith('/search')) {
    return '/search'
  }

  if (pathname.startsWith('/archive') || pathname.startsWith('/wrong-book')) {
    return '/archive'
  }

  if (pathname.startsWith('/favorites')) {
    return '/favorites'
  }

  if (pathname.startsWith('/profile')) {
    return '/profile'
  }

  return '/learn'
}

function AppShell({ publicMode = false }: AppShellProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const avatarInputRef = useRef<HTMLInputElement>(null)
  const [avatarUploading, setAvatarUploading] = useState(false)
  const { message } = AntdApp.useApp()
  const token = useAuthStore((state) => state.token)
  const profile = useAuthStore((state) => state.profile)
  const setProfile = useAuthStore((state) => state.setProfile)
  const logout = useAuthStore((state) => state.logout)
  const selectedKey = resolveSelectedKey(location.pathname)
  const userId = profile?.id ?? parseUserIdFromToken(token)
  const avatarUrl = profile?.avatar
    ? /^(https?:|data:|blob:|\/)/.test(profile.avatar)
      ? profile.avatar
      : getUserAvatarUrl(profile.avatar)
    : undefined
  const userName = profile?.nickname || (userId ? `用户 ${userId.slice(-4)}` : '未登录')
  const currentPath = `${location.pathname}${location.search}`

  useEffect(() => {
    return listenUnauthorized(() => {
      queryClient.clear()
      message.warning('登录状态已失效，请重新登录')
      navigate(buildLoginPath(currentPath))
    })
  }, [currentPath, message, navigate])

  function handleMenuClick(key: string) {
    if (publicMode && ['/learn', '/archive', '/favorites', '/search'].includes(key) && !token) {
      navigate(buildLoginPath(key))
      return
    }

    navigate(key)
  }

  async function handleAvatarFileChange(fileList: FileList | null) {
    const image = fileList?.[0]
    if (!image) {
      return
    }

    if (!image.type.startsWith('image/')) {
      message.warning('请选择图片文件')
      return
    }

    if (image.size > 2 * 1024 * 1024) {
      message.warning('头像不能超过 2MB')
      return
    }

    setAvatarUploading(true)
    try {
      const nextProfile = await uploadUserAvatarMultipart(image)
      setProfile(nextProfile)
      message.success('头像已更新')
    } catch (error) {
      message.error(error instanceof Error ? error.message : '头像上传失败')
    } finally {
      setAvatarUploading(false)
      if (avatarInputRef.current) {
        avatarInputRef.current.value = ''
      }
    }
  }

  return (
    <div className="app-frame">
      <header className="surface-card app-header app-header--plain">
        <div className="app-header__leading">
          <button className="brand-pill" onClick={() => navigate('/')} type="button">
            <Avatar
              shape="square"
              size={40}
              style={{
                background: 'linear-gradient(135deg, #f8c640, #ffcf5a)',
                borderRadius: 12,
                color: '#1f2937',
                fontWeight: 800,
              }}
            >
              AI
            </Avatar>
            <div className="brand-pill__copy">
              <Typography.Title level={5} style={{ fontSize: 18, margin: 0 }}>
                AI Interview
              </Typography.Title>
              <Typography.Text style={{ color: '#6b7280' }}>刷题、看题解、做自测</Typography.Text>
            </div>
          </button>
          <div className="soft-chip">
            <Badge color="#0f9f6e" />
            <span>{token ? '已登录' : '未登录也可浏览题库'}</span>
          </div>
        </div>

        <nav className="app-nav">
          <Menu
            mode="horizontal"
            selectedKeys={[selectedKey]}
            items={navigationItems}
            onClick={({ key }) => handleMenuClick(key)}
          />
        </nav>

        <Space size={10}>
          <Button className="app-header__search" onClick={() => navigate('/search')} type="text">
            搜索题目
          </Button>
          {token ? (
            <Dropdown
              menu={{
                items: [
                  {
                    key: 'profile',
                    disabled: true,
                    label: (
                      <div className="user-menu-card">
                        <Avatar className="user-menu-card__avatar" src={avatarUrl} size={42}>
                          {userId?.slice(-2) ?? 'AI'}
                        </Avatar>
                        <div>
                          <Typography.Text strong>{userName}</Typography.Text>
                          <Typography.Text className="user-menu-card__caption">已同步学习记录</Typography.Text>
                        </div>
                      </div>
                    ),
                  },
                  { type: 'divider' },
                  {
                    icon: <UserOutlined />,
                    key: '/profile',
                    label: '个人中心',
                  },
                  {
                    icon: <CompassOutlined />,
                    key: '/learn',
                    label: '继续刷题',
                  },
                  {
                    icon: <TrophyOutlined />,
                    key: '/archive',
                    label: '学习档案',
                  },
                  {
                    icon: <HeartOutlined />,
                    key: '/favorites',
                    label: '我的收藏',
                  },
                  {
                    icon: <SettingOutlined />,
                    key: 'avatar',
                    label: avatarUploading ? '上传中...' : '更换头像',
                  },
                  { type: 'divider' },
                  {
                    danger: true,
                    icon: <LogoutOutlined />,
                    key: 'logout',
                    label: '退出登录',
                  },
                ],
                onClick: ({ key }) => {
                  if (key === 'logout') {
                    logout()
                    queryClient.clear()
                    resetUnauthorizedState()
                    navigate('/')
                    return
                  }
                  if (key === 'avatar') {
                    avatarInputRef.current?.click()
                    return
                  }
                  navigate(key)
                },
              }}
              placement="bottomRight"
              trigger={['click']}
            >
              <button className="user-avatar-trigger" type="button">
                <Avatar className="user-avatar-trigger__avatar" src={avatarUrl} size={40}>
                  {userId?.slice(-2) ?? 'AI'}
                </Avatar>
                <span className="user-avatar-trigger__copy">
                  <Typography.Text strong>{userName}</Typography.Text>
                  <Typography.Text>今日继续</Typography.Text>
                </span>
              </button>
            </Dropdown>
          ) : (
            <button className="user-avatar-trigger user-avatar-trigger--guest" onClick={() => navigate(buildLoginPath(currentPath))} type="button">
              <Avatar className="user-avatar-trigger__avatar" icon={<UserOutlined />} size={40} />
              <span className="user-avatar-trigger__copy">
                <Typography.Text strong>登录</Typography.Text>
                <Typography.Text>同步进度</Typography.Text>
              </span>
            </button>
          )}
          <input
            accept="image/*"
            className="avatar-file-input"
            onChange={(event) => void handleAvatarFileChange(event.target.files)}
            ref={avatarInputRef}
            type="file"
          />
        </Space>
      </header>

      <main className="app-main">
        <Layout.Content className="app-page">
          <LazyPage>
            <Outlet />
          </LazyPage>
        </Layout.Content>
      </main>
    </div>
  )
}

function ProtectedOutlet() {
  const location = useLocation()
  const token = useAuthStore((state) => state.token)

  if (!token) {
    return <Navigate to={buildLoginPath(`${location.pathname}${location.search}`)} replace />
  }

  return <AppShell />
}

function PublicOutlet() {
  return <AppShell publicMode />
}

function LoginRoute() {
  const token = useAuthStore((state) => state.token)

  if (token) {
    return <Navigate to="/" replace />
  }

  return (
    <LazyPage>
      <LoginPage />
    </LazyPage>
  )
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <PublicOutlet />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: 'question-banks', element: <QuestionBanksPage /> },
      { path: 'question-banks/:questionBankId', element: <QuestionBankDetailPage /> },
      { path: 'questions/:questionId', element: <QuestionDetailPage /> },
    ],
  },
  {
    path: '/login',
    element: <LoginRoute />,
  },
  {
    path: '/',
    element: <ProtectedOutlet />,
    children: [
      { path: 'learn', element: <DashboardPage /> },
      { path: 'profile', element: <ProfilePage /> },
      { path: 'search', element: <SearchPage /> },
      { path: 'archive', element: <StudyPage /> },
      { path: 'wrong-book', element: <StudyPage tab="wrong-book" /> },
      { path: 'favorites', element: <StudyPage tab="favorites" /> },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
])
