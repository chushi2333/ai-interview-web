import { request } from '@/shared/lib/request'
import type {
  Question,
  QuestionListVo,
  QuestionSelfTestListVo,
  QuestionSelfTestSubmitResultVo,
} from '@/shared/types/domain'

export type SubmitSelfTestPayload = {
  selectedAnswer: string
}

export function getQuestionById(questionId: string) {
  return request<Question>(`/api/question/${questionId}`)
}

export function getQuestionPreviewById(questionId: string) {
  return request<Question>(`/api/question/${questionId}/preview`)
}

export function getQuestionList(params?: { userId?: string; lastId?: string; size?: number }) {
  return request<QuestionListVo>('/api/questions', {
    query: {
      user_id: params?.userId,
      last_id: params?.lastId,
      size: params?.size ?? 10,
    },
  })
}

export function getQuestionSelfTests(questionId: string) {
  return request<QuestionSelfTestListVo>(`/api/question/${questionId}/self-tests`)
}

export function submitQuestionSelfTest(selfTestId: string, payload: SubmitSelfTestPayload) {
  return request<QuestionSelfTestSubmitResultVo>(`/api/self-test/${selfTestId}/submit`, {
    method: 'POST',
    body: JSON.stringify({
      // 后端全局 JSON 命名策略是 snake_case，所以这里显式传 selected_answer。
      selected_answer: payload.selectedAnswer,
    }),
  })
}

export function favoriteQuestion(questionId: string) {
  return request<void>(`/api/question/${questionId}/favorite`, {
    method: 'POST',
  })
}

export function unfavoriteQuestion(questionId: string) {
  return request<void>(`/api/question/${questionId}/favorite`, {
    method: 'DELETE',
  })
}
