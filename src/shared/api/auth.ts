import { request } from '@/shared/lib/request'
import type { UserLoginVo } from '@/shared/types/domain'

export type LoginViaSMSPayload = {
  phone: string
  captchaCode: string
}

// 这里先走短信登录，不走邮箱/密码登录。
// 原因不是前端想偷懒，而是后端当前两个密码登录 DTO 校验规则有问题：
// 1. 邮箱登录把 email 按手机号校验
// 2. 手机密码登录把 password 也按手机号校验
// 所以前端先切到短信登录，能稳定和当前后端联调。
export function loginViaSMS(payload: LoginViaSMSPayload) {
  return request<UserLoginVo>('/api/auth/login-via-sms', {
    method: 'POST',
    body: JSON.stringify({
      phone: payload.phone,
      // 后端全局 JSON 命名策略是 snake_case，所以这里要显式传 captcha_code。
      // 如果继续传 camelCase 的 captchaCode，Spring 收到后就会是 null。
      captcha_code: payload.captchaCode,
    }),
  })
}

export function requestSMSCaptcha(phone: string) {
  return request<void>('/api/auth/captcha/sms', {
    method: 'POST',
    query: { phone },
  })
}
