export type UserLoginVo = {
  token: string
}

export type UserProfile = {
  id: string
  nickname: string | null
  avatar: string | null
  phone: string | null
  joinTime: string | null
  roles: number
}

export type QuestionBank = {
  id: string
  title: string
  description: string
  picture: string | null
  userId: string
  editTime: string | null
  createTime: string
  updateTime: string
  isDelete: number
}

export type QuestionBankListVo = {
  questionBankList: QuestionBank[]
}

export type Question = {
  id: string
  title: string
  content: string | null
  tags: string
  answer: string
  difficulty: number
  isMemberOnly: number
  questionBankId?: string | null
  questionBankTitle?: string | null
  userId: string
  editTime: string | null
  createTime: string
  updateTime: string
  isDelete: number
}

export type QuestionListVo = {
  questionList: Question[]
}

export type QuestionSearchItem = {
  id: string
  title: string
  content: string | null
  answer: string
  tags: string[]
  difficulty: number
  isMemberOnly: number
  userId: string
  questionBankId?: string | null
  questionBankTitle?: string | null
  createdAt: string
}

export type QuestionSearchVo = {
  questionList: QuestionSearchItem[]
}

export type QuestionSelfTestOption = {
  id: string
  optionKey: string
  content: string
  sortOrder: number
}

export type QuestionSelfTest = {
  id: string
  questionId: string
  content: string
  options: QuestionSelfTestOption[]
}

export type QuestionSelfTestListVo = {
  tests: QuestionSelfTest[]
}

export type QuestionSelfTestSubmitResultVo = {
  recordId: string
  selfTestId: string
  questionId: string
  isCorrect: number
  selectedAnswer: string
  correctAnswer: string
  explanation: string
}

export type UserSignInStatVo = {
  signedToday: boolean
  currentStreak: number
  currentMonthSignDays: number
  totalSignDays: number
}

export type UserSignInRecordsVo = {
  year: number
  signedDates: string[]
}

export type QuestionFavoriteVo = {
  id: string
  questionId: string
  questionTitle: string
  questionDifficulty: number
  questionBankId: string | null
  questionBankTitle: string | null
  createTime: string
}

export type QuestionFavoriteListVo = {
  questions: QuestionFavoriteVo[]
}

export type QuestionWrongBookVo = {
  recordId: string
  selfTestId: string
  questionId: string
  questionTitle: string
  questionBankId: string | null
  questionBankTitle: string | null
  selfTestContent: string
  selectedAnswer: string
  correctAnswer: string
  explanation: string
  wrongCount: number
  lastWrongTime: string
}

export type QuestionWrongBookListVo = {
  questions: QuestionWrongBookVo[]
}

export type QuestionViewRecordVo = {
  id: string
  questionId: string
  questionTitle: string
  questionDifficulty: number
  viewDate: string
  createTime: string
}

export type QuestionViewRecordListVo = {
  records: QuestionViewRecordVo[]
}

export type QuestionPracticeRecordVo = {
  id: string
  questionId: string
  questionTitle: string
  questionDifficulty: number
  isCorrect: number
  durationSeconds: number | null
  practiceDate: string
  createTime: string
}

export type QuestionPracticeRecordListVo = {
  records: QuestionPracticeRecordVo[]
}

export type UserStudyRecordsVo = {
  date: string
  viewRecords: QuestionViewRecordVo[]
  practiceRecords: QuestionPracticeRecordVo[]
}


export type AiChatSessionVo = {
  id: string
  questionId: string
  questionTitle: string | null
  title: string | null
  status: string
  createTime: string
  updateTime: string
}

export type AiChatSessionListVo = {
  sessions: AiChatSessionVo[]
}

export type AiChatMessageVo = {
  id: string
  sessionId: string
  questionId: string
  role: 'user' | 'assistant' | 'system' | string
  content: string
  modelName: string | null
  status: string
  errorMessage: string | null
  latencyMs: number | null
  createTime: string
}

export type AiChatMessageListVo = {
  messages: AiChatMessageVo[]
}

export type AiChatMessageSendVo = {
  userMessage: AiChatMessageVo
  assistantMessage: AiChatMessageVo
}
