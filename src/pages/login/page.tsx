import { useMutation } from '@tanstack/react-query'
import { App, Button, Form, Input, Space, Typography } from 'antd'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'

import { queryClient } from '@/app/providers'
import { loginViaSMS, requestSMSCaptcha } from '@/shared/api/auth'
import { getCurrentUserProfile } from '@/shared/api/user'
import { resetUnauthorizedState } from '@/shared/lib/request'
import { getSafeRedirectPath } from '@/shared/lib/redirect'
import { useAuthStore } from '@/shared/store/auth-store'

export function LoginPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { message } = App.useApp()
  const [form] = Form.useForm<{ phone: string; captchaCode: string }>()
  const [countdown, setCountdown] = useState(0)
  const setToken = useAuthStore((state) => state.setToken)
  const setProfile = useAuthStore((state) => state.setProfile)
  const redirectPath = getSafeRedirectPath(searchParams.get('redirect'))

  const loginMutation = useMutation({
    mutationFn: loginViaSMS,
    onSuccess: async (data) => {
      queryClient.clear()
      resetUnauthorizedState()
      setToken(data.token)
      try {
        const profile = await getCurrentUserProfile()
        setProfile(profile)
      } catch {
        setProfile(null)
        message.warning('登录成功，用户资料同步失败，请刷新重试')
      }
      message.success('登录成功')
      navigate(redirectPath, { replace: true })
    },
    onError: (error) => {
      message.error(error instanceof Error ? error.message : '登录失败')
    },
  })

  const captchaMutation = useMutation({
    mutationFn: requestSMSCaptcha,
    onSuccess: () => {
      message.success('验证码已发送，请查看后端控制台输出')
      setCountdown(60)
    },
    onError: (error) => {
      message.error(error instanceof Error ? error.message : '验证码发送失败')
    },
  })

  useEffect(() => {
    if (countdown <= 0) {
      return
    }

    const timer = window.setTimeout(() => setCountdown((previous) => previous - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [countdown])

  function handleFinish(values: { phone: string; captchaCode: string }) {
    loginMutation.mutate(values)
  }

  async function handleRequestCaptcha() {
    const phone = form.getFieldValue('phone')
    if (!phone) {
      message.warning('请先输入手机号')
      return
    }

    await form.validateFields(['phone'])
    captchaMutation.mutate(phone)
  }

  return (
    <div className="login-page">
      <div className="login-page__panel">
        <div className="login-page__intro">
          <Typography.Text className="login-page__eyebrow">SIGN IN</Typography.Text>
          <Typography.Title level={1} className="login-page__title">
            登录后继续刷题，
            <br />
            把收藏、错题和自测记录留在这里。
          </Typography.Title>
          <Typography.Paragraph className="login-page__caption">
            现在先用手机号验证码联调。未登录可以先浏览题库和目录，登录后再继续阅读完整题解和提交自测。
          </Typography.Paragraph>

          <div className="login-page__rail">
            <div className="login-page__rail-item">
              <Typography.Text strong>题库目录公开浏览</Typography.Text>
              <Typography.Text>先看专题和题目列表，再决定从哪里开始。</Typography.Text>
            </div>
            <div className="login-page__rail-item">
              <Typography.Text strong>学习记录自动沉淀</Typography.Text>
              <Typography.Text>签到、收藏、错题和自测结果都会同步保留。</Typography.Text>
            </div>
            <div className="login-page__rail-item">
              <Typography.Text strong>验证码来自后端控制台</Typography.Text>
              <Typography.Text>当前阶段先把联调链路跑通，后面再接正式短信。</Typography.Text>
            </div>
          </div>
        </div>

        <div className="login-form-surface">
          <Space direction="vertical" size={24} style={{ width: '100%' }}>
            <div>
              <Typography.Title level={2} style={{ fontSize: 28, margin: 0 }}>
                手机号验证码登录
              </Typography.Title>
              <Typography.Text style={{ color: '#6f7d94' }}>输入手机号后，去后端控制台查看验证码。</Typography.Text>
            </div>

            <Form form={form} layout="vertical" onFinish={handleFinish}>
              <Form.Item
                label="手机号"
                name="phone"
                rules={[
                  { required: true, message: '请输入手机号' },
                  { pattern: /^1\d{10}$/, message: '请输入合法的中国大陆手机号' },
                ]}
              >
                <Input placeholder="请输入手机号" size="large" />
              </Form.Item>

              <Form.Item label="验证码" required>
                <div className="login-code-row">
                  <Form.Item
                    name="captchaCode"
                    noStyle
                    rules={[
                      { required: true, message: '请输入验证码' },
                      { pattern: /^\d{6}$/, message: '验证码必须是 6 位数字' },
                    ]}
                  >
                    <Input placeholder="请输入 6 位验证码" size="large" />
                  </Form.Item>
                  <Button disabled={countdown > 0} loading={captchaMutation.isPending} onClick={handleRequestCaptcha} size="large">
                    {countdown > 0 ? `${countdown}s` : '获取验证码'}
                  </Button>
                </div>
              </Form.Item>

              <Space direction="vertical" size={14} style={{ marginTop: 10, width: '100%' }}>
                <Button block htmlType="submit" loading={loginMutation.isPending} size="large" type="primary">
                  登录并开始学习
                </Button>
                <Button block onClick={() => navigate('/question-banks')} size="large">
                  先继续浏览题库
                </Button>
              </Space>
            </Form>

            <Typography.Text style={{ color: '#7b879b', fontSize: 13 }}>
              暂时不登录也可以先去 <Link to="/question-banks">浏览题库目录</Link>
            </Typography.Text>
          </Space>
        </div>
      </div>
    </div>
  )
}
