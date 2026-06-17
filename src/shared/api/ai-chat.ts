import { request } from '@/shared/lib/request'
import type {
  AiChatMessageListVo,
  AiChatMessageSendVo,
  AiChatSessionListVo,
  AiChatSessionVo,
} from '@/shared/types/domain'

export type CreateAiChatSessionPayload = {
  title?: string
}

export type SendAiChatMessagePayload = {
  content: string
}

export function createQuestionChatSession(questionId: string, payload: CreateAiChatSessionPayload = {}) {
  return request<AiChatSessionVo>(`/api/ai/question/${questionId}/chat/sessions`, {
    method: 'POST',
    body: JSON.stringify({
      title: payload.title,
    }),
  })
}

export function getQuestionChatSessions(questionId: string, params?: { lastId?: string; size?: number }) {
  return request<AiChatSessionListVo>(`/api/ai/question/${questionId}/chat/sessions`, {
    query: {
      last_id: params?.lastId,
      size: params?.size ?? 10,
    },
  })
}

export function sendAiChatMessage(sessionId: string, payload: SendAiChatMessagePayload) {
  return request<AiChatMessageSendVo>(`/api/ai/chat/sessions/${sessionId}/messages`, {
    method: 'POST',
    body: JSON.stringify({
      content: payload.content,
    }),
  })
}

export function getAiChatMessages(sessionId: string, params?: { lastId?: string; size?: number }) {
  return request<AiChatMessageListVo>(`/api/ai/chat/sessions/${sessionId}/messages`, {
    query: {
      last_id: params?.lastId,
      size: params?.size ?? 20,
    },
  })
}
