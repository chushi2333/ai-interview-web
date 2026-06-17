import { request } from '@/shared/lib/request'
import type { QuestionSearchVo } from '@/shared/types/domain'

export type SearchQuestionParams = {
  keyword: string
  difficulty?: number
  tag?: string
}

export function searchQuestions(params: SearchQuestionParams) {
  return request<QuestionSearchVo>('/api/questions/search', {
    query: {
      keyword: params.keyword,
      difficulty: params.difficulty,
      tag: params.tag,
      page: 0,
      size: 10,
    },
  })
}
