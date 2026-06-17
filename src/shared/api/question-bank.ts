import { request } from '@/shared/lib/request'
import type { QuestionBank, QuestionBankListVo, QuestionListVo } from '@/shared/types/domain'

export function getQuestionBankList() {
  return request<QuestionBankListVo>('/api/question-banks', {
    query: {
      size: 10,
    },
  })
}

export function getQuestionBankById(questionBankId: string) {
  return request<QuestionBank>(`/api/question-bank/${questionBankId}`)
}

export function getQuestionsByBankId(questionBankId: string) {
  return request<QuestionListVo>(`/api/question-bank/${questionBankId}/questions`, {
    query: {
      size: 20,
    },
  })
}
