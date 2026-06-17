import { useEffect, useRef, useState } from 'react'

import {
  CalendarOutlined,
  CameraOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CompassOutlined,
  HeartOutlined,
  LockOutlined,
  ReadOutlined,
  SaveOutlined,
  TrophyOutlined,
  WarningOutlined,
} from '@ant-design/icons'
import { useMutation, useQuery } from '@tanstack/react-query'
import { App, Avatar, Button, Empty, Form, Input, Modal, Space, Tag, Typography } from 'antd'
import dayjs from 'dayjs'
import { useNavigate } from 'react-router-dom'

import {
  getFavoriteQuestions,
  getQuestionPracticeRecords,
  getQuestionViewRecords,
  getSignInStat,
  getWrongBookList,
} from '@/shared/api/study'
import {
  getUserAvatarUrl,
  getCurrentUserProfile,
  updateUserPassword,
  updateUserProfile,
  uploadUserAvatarMultipart,
} from '@/shared/api/user'
import { parseUserIdFromToken } from '@/shared/lib/auth'
import { ApiError } from '@/shared/lib/request'
import { useAuthStore } from '@/shared/store/auth-store'

function getRoleLabel(roles: number | null | undefined) {
  if (!roles) {
    return '普通用户'
  }

  if ((roles & 4) === 4) {
    return '超级管理员'
  }

  if ((roles & 2) === 2) {
    return '管理员'
  }

  return '普通用户'
}

export function ProfilePage() {
  const navigate = useNavigate()
  const { message } = App.useApp()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const token = useAuthStore((state) => state.token)
  const profile = useAuthStore((state) => state.profile)
  const setProfile = useAuthStore((state) => state.setProfile)
  const logout = useAuthStore((state) => state.logout)
  const [avatarUploading, setAvatarUploading] = useState(false)
  const [passwordModalOpen, setPasswordModalOpen] = useState(false)
  const userId = profile?.id ?? parseUserIdFromToken(token)
  const avatarUrl = profile?.avatar
    ? /^(https?:|data:|blob:|\/)/.test(profile.avatar)
      ? profile.avatar
      : getUserAvatarUrl(profile.avatar)
    : undefined
  const userName = profile?.nickname || (userId ? `用户 ${userId.slice(-4)}` : '用户')
  const [profileForm] = Form.useForm<{ nickname: string }>()
  const [passwordForm] = Form.useForm<{ oldPassword?: string; newPassword: string; confirmPassword: string }>()

  const profileQuery = useQuery({
    queryKey: ['user-profile'],
    queryFn: getCurrentUserProfile,
  })
  const signInStatQuery = useQuery({ queryKey: ['sign-in-stat'], queryFn: getSignInStat })
  const favoriteQuery = useQuery({ queryKey: ['favorites'], queryFn: getFavoriteQuestions })
  const wrongBookQuery = useQuery({ queryKey: ['wrong-book'], queryFn: getWrongBookList })
  const viewRecordQuery = useQuery({ queryKey: ['question-view-records', 'profile'], queryFn: () => getQuestionViewRecords(5) })
  const practiceRecordQuery = useQuery({ queryKey: ['question-practice-records', 'profile'], queryFn: () => getQuestionPracticeRecords(5) })

  const favoriteItems = favoriteQuery.data?.questions ?? []
  const wrongBookItems = wrongBookQuery.data?.questions ?? []
  const viewRecordItems = viewRecordQuery.data?.records ?? []
  const practiceRecordItems = practiceRecordQuery.data?.records ?? []
  const signInStat = signInStatQuery.data

  const profileMutation = useMutation({
    mutationFn: updateUserProfile,
    onSuccess: (nextProfile) => {
      setProfile(nextProfile)
      message.success('昵称已更新')
    },
    onError: (error) => {
      message.error(error instanceof Error ? error.message : '昵称更新失败')
    },
  })

  const passwordMutation = useMutation({
    mutationFn: updateUserPassword,
    onSuccess: () => {
      message.success('密码已更新，请重新登录')
      setPasswordModalOpen(false)
      passwordForm.resetFields()
      logout()
      navigate('/login')
    },
    onError: (error) => {
      if (error instanceof ApiError && error.data && typeof error.data === 'object') {
        const fieldErrors = error.data as Partial<Record<'oldPassword' | 'newPassword', string>>
        const fields = Object.entries(fieldErrors)
          .filter((entry): entry is ['oldPassword' | 'newPassword', string] => typeof entry[1] === 'string')
          .map(([name, errors]) => ({ name, errors: [errors] }))

        if (fields.length > 0) {
          passwordForm.setFields(fields)
          return
        }
      }

      if (error instanceof Error && (error.message.includes('Wrong old password') || error.message.includes('旧密码不正确'))) {
        passwordForm.setFields([{ name: 'oldPassword', errors: ['旧密码不正确'] }])
        return
      }

      if (error instanceof Error && (error.message.includes('Old password') || error.message.includes('请输入旧密码'))) {
        passwordForm.setFields([{ name: 'oldPassword', errors: ['请输入旧密码'] }])
        return
      }

      message.error(error instanceof Error ? error.message : '密码更新失败')
    },
  })

  useEffect(() => {
    if (profileQuery.data) {
      setProfile(profileQuery.data)
    }
  }, [profileQuery.data, setProfile])

  useEffect(() => {
    profileForm.setFieldsValue({ nickname: profile?.nickname ?? '' })
  }, [profile?.nickname, profileForm])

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
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  return (
    <Space direction="vertical" size={26} style={{ width: '100%' }}>
      <section className="profile-hero">
        <div className="profile-hero__glow" />
        <div className="profile-identity">
          <button className="profile-avatar-button" onClick={() => fileInputRef.current?.click()} type="button">
            <Avatar className="profile-avatar" src={avatarUrl} size={104}>
              {userId?.slice(-2) ?? 'AI'}
            </Avatar>
            <span className="profile-avatar-button__badge">
              <CameraOutlined />
            </span>
          </button>
          <input
            accept="image/*"
            className="avatar-file-input"
            onChange={(event) => void handleAvatarFileChange(event.target.files)}
            ref={fileInputRef}
            type="file"
          />

          <div className="profile-identity__copy">
            <Typography.Text className="page-kicker">PROFILE</Typography.Text>
            <Typography.Title level={1}>{userName}</Typography.Title>
            <Space wrap>
              <Tag color="blue">ID {userId ?? '未知'}</Tag>
              <Tag color="gold">{getRoleLabel(profile?.roles)}</Tag>
              <Tag color={signInStat?.signedToday ? 'green' : 'orange'}>
                {signInStat?.signedToday ? '今日已签到' : '今日未签到'}
              </Tag>
            </Space>
          </div>
        </div>

        <div className="profile-hero__actions">
          <Button icon={<CameraOutlined />} loading={avatarUploading} onClick={() => fileInputRef.current?.click()} size="large">
            更换头像
          </Button>
          <Button icon={<CompassOutlined />} onClick={() => navigate('/learn')} size="large" type="primary">
            继续刷题
          </Button>
        </div>
      </section>

      <section className="profile-stats-grid">
        <div className="profile-stat-card">
          <CalendarOutlined />
          <span>连续签到</span>
          <strong>{signInStat?.currentStreak ?? 0} 天</strong>
        </div>
        <div className="profile-stat-card">
          <TrophyOutlined />
          <span>累计签到</span>
          <strong>{signInStat?.totalSignDays ?? 0} 天</strong>
        </div>
        <div className="profile-stat-card">
          <HeartOutlined />
          <span>收藏题目</span>
          <strong>{favoriteItems.length} 道</strong>
        </div>
        <div className="profile-stat-card">
          <WarningOutlined />
          <span>错题复盘</span>
          <strong>{wrongBookItems.length} 道</strong>
        </div>
      </section>

      <section className="profile-content-grid">
        <div className="profile-panel profile-panel--account">
          <div className="profile-panel__header">
            <div>
              <Typography.Title level={4}>账号资料</Typography.Title>
              <Typography.Text>修改你的展示昵称，手机号用于登录识别。</Typography.Text>
            </div>
          </div>

          <Form
            form={profileForm}
            layout="vertical"
            onFinish={(values) => profileMutation.mutate(values)}
          >
            <Form.Item
              label="昵称"
              name="nickname"
              rules={[
                { required: true, message: '请输入昵称' },
                { max: 32, message: '昵称不能超过 32 个字符' },
              ]}
            >
              <Input placeholder="输入你的昵称" size="large" />
            </Form.Item>
            <Form.Item label="手机号">
              <Input disabled size="large" value={profile?.phone ?? '暂无手机号'} />
            </Form.Item>
            <Space wrap>
              <Button icon={<SaveOutlined />} loading={profileMutation.isPending} htmlType="submit" type="primary">
                保存资料
              </Button>
              <Button icon={<LockOutlined />} onClick={() => setPasswordModalOpen(true)}>
                修改密码
              </Button>
            </Space>
          </Form>
        </div>

        <div className="profile-panel profile-panel--study">
          <div className="profile-panel__header">
            <div>
              <Typography.Title level={4}>最近学习</Typography.Title>
              <Typography.Text>把看过的题和做过的自测放在一起，方便继续接着学。</Typography.Text>
            </div>
            <Button type="link" onClick={() => navigate('/archive')}>
              去学习档案
            </Button>
          </div>

          <div className="profile-study-columns">
            <div>
              <div className="profile-study-columns__title">
                <ClockCircleOutlined />
                <span>最近看过</span>
              </div>
              {viewRecordQuery.isPending ? (
                <Typography.Text style={{ color: '#667085' }}>正在加载浏览记录...</Typography.Text>
              ) : viewRecordItems.length ? (
                <div className="profile-mini-list">
                  {viewRecordItems.map((item) => (
                    <button className="profile-mini-list__item" key={item.id} onClick={() => navigate(`/questions/${item.questionId}`)} type="button">
                      <ReadOutlined />
                      <span>
                        <strong>{item.questionTitle}</strong>
                        <em>{dayjs(item.createTime).format('M月D日 HH:mm')} 阅读</em>
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <Empty description="暂无浏览记录" />
              )}
            </div>

            <div>
              <div className="profile-study-columns__title">
                <CheckCircleOutlined />
                <span>最近自测</span>
              </div>
              {practiceRecordQuery.isPending ? (
                <Typography.Text style={{ color: '#667085' }}>正在加载自测记录...</Typography.Text>
              ) : practiceRecordItems.length ? (
                <div className="profile-mini-list">
                  {practiceRecordItems.map((item) => (
                    <button className="profile-mini-list__item" key={item.id} onClick={() => navigate(`/questions/${item.questionId}`)} type="button">
                      {item.isCorrect === 1 ? <CheckCircleOutlined /> : <WarningOutlined />}
                      <span>
                        <strong>{item.questionTitle}</strong>
                        <em>
                          {item.isCorrect === 1 ? '回答正确' : '需要复盘'}
                          {' · '}
                          {dayjs(item.createTime).format('M月D日 HH:mm')}
                        </em>
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <Empty description="暂无自测记录" />
              )}
            </div>
          </div>
        </div>

        <div className="profile-panel">
          <div className="profile-panel__header">
            <div>
              <Typography.Title level={4}>最近收藏</Typography.Title>
              <Typography.Text>先从收藏题目继续补薄弱点。</Typography.Text>
            </div>
            <Button type="link" onClick={() => navigate('/favorites')}>
              查看全部
            </Button>
          </div>

          {favoriteQuery.isPending ? (
            <Typography.Text style={{ color: '#667085' }}>正在加载收藏...</Typography.Text>
          ) : favoriteItems.length ? (
            <div className="profile-mini-list">
              {favoriteItems.slice(0, 4).map((item) => (
                <button className="profile-mini-list__item" key={item.id} onClick={() => navigate(`/questions/${item.questionId}`)} type="button">
                  <ReadOutlined />
                  <span>
                    <strong>{item.questionTitle}</strong>
                    <em>{item.questionBankTitle ? `来自 ${item.questionBankTitle}` : dayjs(item.createTime).format('M月D日收藏')}</em>
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <Empty description="还没有收藏题目" />
          )}
        </div>

        <div className="profile-panel profile-panel--warm">
          <div className="profile-panel__header">
            <div>
              <Typography.Title level={4}>错题提醒</Typography.Title>
              <Typography.Text>优先处理最近做错的自测题。</Typography.Text>
            </div>
            <Button type="link" onClick={() => navigate('/wrong-book')}>
              去错题本
            </Button>
          </div>

          {wrongBookQuery.isPending ? (
            <Typography.Text style={{ color: '#667085' }}>正在加载错题...</Typography.Text>
          ) : wrongBookItems.length ? (
            <div className="profile-mini-list">
              {wrongBookItems.slice(0, 4).map((item) => (
                <button className="profile-mini-list__item" key={item.recordId} onClick={() => navigate(`/questions/${item.questionId}`)} type="button">
                  <WarningOutlined />
                  <span>
                    <strong>{item.questionTitle}</strong>
                    <em>错误 {item.wrongCount} 次，正确答案 {item.correctAnswer}</em>
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <Empty description="当前没有错题" />
          )}
        </div>
      </section>

      <Modal
        confirmLoading={passwordMutation.isPending}
        okText="确认修改"
        onCancel={() => setPasswordModalOpen(false)}
        onOk={() => passwordForm.submit()}
        open={passwordModalOpen}
        title="修改密码"
      >
        <Form
          form={passwordForm}
          layout="vertical"
          onFinish={(values) =>
            passwordMutation.mutate({
              oldPassword: values.oldPassword,
              newPassword: values.newPassword,
            })
          }
        >
          <Form.Item label="旧密码" name="oldPassword">
            <Input.Password placeholder="首次设置密码可以不填" />
          </Form.Item>
          <Form.Item
            label="新密码"
            name="newPassword"
            rules={[{ required: true, message: '请输入新密码' }]}
          >
            <Input.Password placeholder="至少 8 位，包含大小写字母和数字" />
          </Form.Item>
          <Form.Item
            dependencies={['newPassword']}
            label="确认新密码"
            name="confirmPassword"
            rules={[
              { required: true, message: '请再次输入新密码' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('newPassword') === value) {
                    return Promise.resolve()
                  }
                  return Promise.reject(new Error('两次输入的密码不一致'))
                },
              }),
            ]}
          >
            <Input.Password placeholder="再次输入新密码" />
          </Form.Item>
        </Form>
      </Modal>
    </Space>
  )
}
