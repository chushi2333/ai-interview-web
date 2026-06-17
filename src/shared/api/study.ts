import { request } from '@/shared/lib/request'
import type {
  QuestionFavoriteListVo,
  QuestionPracticeRecordListVo,
  QuestionViewRecordListVo,
  QuestionWrongBookListVo,
  UserStudyRecordsVo,
  UserSignInRecordsVo,
  UserSignInStatVo,
} from '@/shared/types/domain'

export function getSignInStat() {
  return request<UserSignInStatVo>('/api/user/sign-in/stat')
}

export function signIn() {
  return request<UserSignInStatVo>('/api/user/sign-in', {
    method: 'POST',
  })
}

export function getSignInRecords(year?: number) {
  return request<UserSignInRecordsVo>('/api/user/sign-in/records', {
    query: {
      year,
    },
  })
}

export function getFavoriteQuestions() {
  return request<QuestionFavoriteListVo>('/api/question/favorites', {
    query: {
      size: 10,
    },
  })
}

export function getWrongBookList() {
  return request<QuestionWrongBookListVo>('/api/self-tests/wrong-book', {
    query: {
      size: 10,
    },
  })
}

export function getQuestionViewRecords(size = 6) {
  return request<QuestionViewRecordListVo>('/api/question/view-records', {
    query: {
      size,
    },
  })
}

export function getQuestionPracticeRecords(size = 6) {
  return request<QuestionPracticeRecordListVo>('/api/question/practice-records', {
    query: {
      size,
    },
  })
}

export function getUserStudyRecords(date: string) {
  return request<UserStudyRecordsVo>('/api/user/study-records', {
    query: {
      date,
    },
  })
}
