import { Fragment, type ReactNode, useEffect, useMemo, useState } from 'react'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  CheckCircleOutlined,
  HeartOutlined,
  LockOutlined,
  LoginOutlined,
  PlusOutlined,
  ReadOutlined,
  RobotOutlined,
  SearchOutlined,
  SendOutlined,
  WarningOutlined,
} from '@ant-design/icons'
import { App, Button, Card, Empty, Input, Radio, Result, Space, Spin, Tag, Typography } from 'antd'
import { useLocation, useNavigate, useParams } from 'react-router-dom'

import {
  createQuestionChatSession,
  getAiChatMessages,
  getQuestionChatSessions,
  sendAiChatMessage,
} from '@/shared/api/ai-chat'
import {
  favoriteQuestion,
  getQuestionById,
  getQuestionPreviewById,
  getQuestionSelfTests,
  submitQuestionSelfTest,
  unfavoriteQuestion,
} from '@/shared/api/question'
import { getQuestionsByBankId } from '@/shared/api/question-bank'
import { getFavoriteQuestions } from '@/shared/api/study'
import { ApiError } from '@/shared/lib/request'
import { buildLoginPath } from '@/shared/lib/redirect'
import { useAuthStore } from '@/shared/store/auth-store'
import type { Question, QuestionSelfTestSubmitResultVo } from '@/shared/types/domain'

function getDifficultyLabel(difficulty: number) {
  return ['未知', '简单', '中等', '困难'][difficulty] ?? '未知'
}

function parseTags(tags: string | string[] | null | undefined) {
  if (!tags) {
    return []
  }

  if (Array.isArray(tags)) {
    return tags
  }

  try {
    const parsed = JSON.parse(tags)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function buildOutlineTitle(text: string) {
  const firstLine = text.split('\n').map((item) => item.trim()).find(Boolean) ?? ''
  const firstSentence = firstLine.split(/[。！？!?.]/).map((item) => item.trim()).find(Boolean) ?? firstLine
  return firstSentence.length > 16 ? `${firstSentence.slice(0, 16)}...` : firstSentence || '正文'
}

function parseAnswerSections(answer: string) {
  const normalized = answer.trim()
  if (!normalized) {
    return []
  }

  const headingSections = normalized
    .split(/\n(?=#{1,3}\s)/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block, index) => {
      const lines = block.split('\n')
      const match = lines[0]?.match(/^#{1,3}\s*(.+)$/)
      if (!match) {
        return null
      }

      const body = lines.slice(1).join('\n').trim()
      return {
        id: `section-${index + 1}`,
        title: match[1].trim(),
        body: body || match[1].trim(),
      }
    })
    .filter(Boolean) as { id: string; title: string; body: string }[]

  if (headingSections.length) {
    return headingSections
  }

  return normalized
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block, index) => ({
      id: `section-${index + 1}`,
      title: buildOutlineTitle(block),
      body: block,
    }))
}

type RichBlock =
  | { type: 'code'; content: string; language?: string }
  | { type: 'image'; alt: string; src: string }
  | { type: 'list'; items: string[]; ordered: boolean }
  | { type: 'quote'; lines: string[] }
  | { type: 'paragraph'; lines: string[] }

function renderInlineText(text: string): ReactNode[] {
  const parts = text.split(/(\[[^\]]+\]\([^)]+\)|`[^`]+`|\*\*[^*]+\*\*)/g).filter(Boolean)
  return parts.map((part, index) => {
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (linkMatch) {
      return (
        <a className="reader-article__link" href={linkMatch[2]} key={`${part}-${index}`} rel="noreferrer" target="_blank">
          {linkMatch[1]}
        </a>
      )
    }

    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code className="reader-inline-code" key={`${part}-${index}`}>
          {part.slice(1, -1)}
        </code>
      )
    }

    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={`${part}-${index}`}>{part.slice(2, -2)}</strong>
    }

    return <Fragment key={`${part}-${index}`}>{part}</Fragment>
  })
}

function parseRichBlocks(body: string): RichBlock[] {
  const blocks: RichBlock[] = []
  const lines = body.split('\n')
  let index = 0

  while (index < lines.length) {
    const current = lines[index].trim()
    if (!current) {
      index += 1
      continue
    }

    const codeStart = current.match(/^```(\w+)?/)
    if (codeStart) {
      const codeLines: string[] = []
      index += 1
      while (index < lines.length && !lines[index].trim().startsWith('```')) {
        codeLines.push(lines[index])
        index += 1
      }
      blocks.push({ type: 'code', language: codeStart[1], content: codeLines.join('\n') })
      index += 1
      continue
    }

    const imageMatch = current.match(/^!\[(.*?)\]\((.+)\)$/)
    if (imageMatch) {
      blocks.push({ type: 'image', alt: imageMatch[1] || '题解配图', src: imageMatch[2] })
      index += 1
      continue
    }

    if (/^>\s+/.test(current)) {
      const quoteLines: string[] = []
      while (index < lines.length && /^>\s+/.test(lines[index].trim())) {
        quoteLines.push(lines[index].trim().replace(/^>\s+/, ''))
        index += 1
      }
      blocks.push({ type: 'quote', lines: quoteLines })
      continue
    }

    const listLines: string[] = []
    const ordered = /^\d+[.)]\s+/.test(current)
    const unordered = /^[-*•]\s+/.test(current)
    if (ordered || unordered) {
      const listPattern = ordered ? /^\d+[.)]\s+/ : /^[-*•]\s+/
      while (index < lines.length && listPattern.test(lines[index].trim())) {
        listLines.push(lines[index].trim().replace(listPattern, ''))
        index += 1
      }
      blocks.push({ type: 'list', ordered, items: listLines })
      continue
    }

    const paragraphLines: string[] = []
    while (index < lines.length) {
      const line = lines[index].trim()
      if (!line || line.startsWith('```') || /^!\[(.*?)\]\((.+)\)$/.test(line) || /^>\s+/.test(line) || /^[-*•]\s+/.test(line) || /^\d+[.)]\s+/.test(line)) {
        break
      }
      paragraphLines.push(line.replace(/^#{1,6}\s+/, ''))
      index += 1
    }
    blocks.push({ type: 'paragraph', lines: paragraphLines })
  }

  return blocks
}

function renderSectionBody(body: string) {
  return parseRichBlocks(body).map((block, index) => {
    if (block.type === 'image') {
      return (
        <figure className="reader-article__figure" key={`image-${index}`}>
          <img alt={block.alt} src={block.src} />
          <figcaption>{block.alt}</figcaption>
        </figure>
      )
    }

    if (block.type === 'code') {
      return (
        <pre className="reader-code-block" key={`code-${index}`}>
          {block.language ? <span>{block.language}</span> : null}
          <code>{block.content}</code>
        </pre>
      )
    }

    if (block.type === 'list') {
      const ListTag = block.ordered ? 'ol' : 'ul'
      return (
        <ListTag className={`reader-article__list${block.ordered ? ' reader-article__list--ordered' : ''}`} key={`list-${index}`}>
          {block.items.map((item) => (
            <li key={item}>{renderInlineText(item)}</li>
          ))}
        </ListTag>
      )
    }

    if (block.type === 'quote') {
      return (
        <blockquote className="reader-article__quote" key={`quote-${index}`}>
          {block.lines.map((line, lineIndex) => (
            <Fragment key={`${line}-${lineIndex}`}>
              {renderInlineText(line)}
              {lineIndex < block.lines.length - 1 ? <br /> : null}
            </Fragment>
          ))}
        </blockquote>
      )
    }

    return (
      <p className="article-body" key={`paragraph-${index}`}>
        {block.lines.map((line, lineIndex) => (
          <Fragment key={`${line}-${lineIndex}`}>
            {renderInlineText(line)}
            {lineIndex < block.lines.length - 1 ? <br /> : null}
          </Fragment>
        ))}
      </p>
    )
  })
}


function renderAiMessageContent(role: string, content: string) {
  if (!content) {
    return null
  }

  if (role === 'user') {
    return content
  }

  return <div className="ai-chat-markdown">{renderSectionBody(content)}</div>
}

function getQuestionErrorCopy(error: unknown, hasToken: boolean) {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return {
        status: '404' as const,
        title: '题目不存在',
        subTitle: '这道题可能已经被删除，或者链接中的题目 ID 不正确。',
      }
    }

    if (error.status === 403) {
      return {
        status: '403' as const,
        title: '暂时不能查看这道题',
        subTitle: hasToken ? '当前账号没有这道题的查看权限。' : '登录后才能查看完整题解和自测内容。',
      }
    }
  }

  return {
    status: 'error' as const,
    title: '题目加载失败',
    subTitle: error instanceof Error ? error.message : '网络或服务暂时不可用，请稍后重试。',
  }
}

export function QuestionDetailPage() {
  const params = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const token = useAuthStore((state) => state.token)
  const { message } = App.useApp()
  const queryClient = useQueryClient()
  const questionId = params.questionId ?? ''
  const currentPath = `${location.pathname}${location.search}`
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({})
  const [submitResults, setSubmitResults] = useState<Record<string, QuestionSelfTestSubmitResultVo>>({})
  const [favoriteState, setFavoriteState] = useState<'idle' | 'favorited'>('idle')
  const [activeTab, setActiveTab] = useState<'answer' | 'test'>('answer')
  const [sideKeyword, setSideKeyword] = useState('')
  const [activeOutlineId, setActiveOutlineId] = useState<string>()
  const [activeAiSessionId, setActiveAiSessionId] = useState<string>()
  const [aiDraft, setAiDraft] = useState('')

  const questionQuery = useQuery({
    queryKey: ['question-detail', questionId],
    queryFn: () => getQuestionById(questionId),
    enabled: token != null && Boolean(questionId),
  })

  const questionPreviewQuery = useQuery({
    queryKey: ['question-preview', questionId],
    queryFn: () => getQuestionPreviewById(questionId),
    enabled: token == null && Boolean(questionId),
  })

  const favoriteQuery = useQuery({
    queryKey: ['favorites', 'question-detail'],
    queryFn: getFavoriteQuestions,
    enabled: token != null,
  })

  const selfTestQuery = useQuery({
    queryKey: ['question-self-tests', questionId],
    queryFn: () => getQuestionSelfTests(questionId),
    enabled: token != null && Boolean(questionId),
  })


  const aiChatSessionsQuery = useQuery({
    queryKey: ['ai-chat-sessions', questionId],
    queryFn: () => getQuestionChatSessions(questionId, { size: 10 }),
    enabled: token != null && Boolean(questionId),
  })

  const aiChatMessagesQuery = useQuery({
    queryKey: ['ai-chat-messages', activeAiSessionId],
    queryFn: () => getAiChatMessages(activeAiSessionId ?? '', { size: 20 }),
    enabled: token != null && Boolean(activeAiSessionId),
  })

  const submitMutation = useMutation({
    mutationFn: ({ selfTestId, selectedAnswer }: { selfTestId: string; selectedAnswer: string }) =>
      submitQuestionSelfTest(selfTestId, { selectedAnswer }),
    onSuccess: (result) => {
      setSubmitResults((current) => ({
        ...current,
        [result.selfTestId]: result,
      }))
      queryClient.invalidateQueries({ queryKey: ['wrong-book'] })
      queryClient.invalidateQueries({ queryKey: ['question-practice-records'] })
      queryClient.invalidateQueries({ queryKey: ['question-practice-stat'] })
      queryClient.invalidateQueries({ queryKey: ['user-study-records'] })
    },
    onError: (error) => {
      message.error(error instanceof Error ? error.message : '提交失败')
    },
  })

  const favoriteMutation = useMutation({
    mutationFn: async () => {
      if (favoriteState === 'favorited') {
        await unfavoriteQuestion(questionId)
        return 'idle' as const
      }

      await favoriteQuestion(questionId)
      return 'favorited' as const
    },
    onSuccess: (nextState) => {
      setFavoriteState(nextState)
      queryClient.invalidateQueries({ queryKey: ['favorites'] })
      message.success(nextState === 'favorited' ? '已加入收藏' : '已取消收藏')
    },
    onError: (error) => {
      message.error(error instanceof Error ? error.message : '收藏操作失败')
    },
  })


  const createAiSessionMutation = useMutation({
    mutationFn: () =>
      createQuestionChatSession(questionId, {
        title: question?.title ? `AI 追问：${question.title}` : 'AI 追问',
      }),
    onSuccess: (session) => {
      setActiveAiSessionId(session.id)
      queryClient.invalidateQueries({ queryKey: ['ai-chat-sessions', questionId] })
      queryClient.invalidateQueries({ queryKey: ['ai-chat-messages', session.id] })
      message.success('已创建新的 AI 对话')
    },
    onError: (error) => {
      message.error(error instanceof Error ? error.message : '创建 AI 对话失败')
    },
  })

  const sendAiMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      let sessionId = activeAiSessionId
      if (!sessionId) {
        const session = await createQuestionChatSession(questionId, {
          title: question?.title ? `AI 追问：${question.title}` : 'AI 追问',
        })
        sessionId = session.id
      }

      const result = await sendAiChatMessage(sessionId, { content })
      return { result, sessionId }
    },
    onSuccess: ({ sessionId }) => {
      setActiveAiSessionId(sessionId)
      setAiDraft('')
      queryClient.invalidateQueries({ queryKey: ['ai-chat-sessions', questionId] })
      queryClient.invalidateQueries({ queryKey: ['ai-chat-messages', sessionId] })
    },
    onError: (error) => {
      message.error(error instanceof Error ? error.message : 'AI 对话发送失败')
    },
  })

  const question = token ? questionQuery.data : questionPreviewQuery.data
  const activeQuestionQuery = token ? questionQuery : questionPreviewQuery
  const questionErrorCopy = activeQuestionQuery.isError ? getQuestionErrorCopy(activeQuestionQuery.error, Boolean(token)) : null
  const questionDetailState = location.state as { bankTitle?: string; questionBankId?: string; questionList?: Question[] } | null
  const sourceQuestionBankId = question?.questionBankId ?? questionDetailState?.questionBankId
  const sourceQuestionBankTitle = question?.questionBankTitle ?? questionDetailState?.bankTitle
  const bankQuestionListQuery = useQuery({
    queryKey: ['question-bank-questions', sourceQuestionBankId],
    queryFn: () => getQuestionsByBankId(sourceQuestionBankId ?? ''),
    enabled: Boolean(sourceQuestionBankId),
  })
  const routedQuestionList = questionDetailState?.questionList
  const bankQuestionList = bankQuestionListQuery.data?.questionList ?? []
  const sideSource = bankQuestionList.length ? bankQuestionList : routedQuestionList?.length ? routedQuestionList : question ? [question] : []
  const selfTests = token ? selfTestQuery.data?.tests ?? [] : []
  const tags = useMemo(() => parseTags(question?.tags), [question?.tags])
  const sideQuestions = useMemo(
    () =>
      sideSource.filter((item) =>
        !sideKeyword.trim()
          ? true
          : item.title.toLowerCase().includes(sideKeyword.trim().toLowerCase()) ||
            (item.content ?? '').toLowerCase().includes(sideKeyword.trim().toLowerCase()),
      ),
    [sideKeyword, sideSource],
  )
  const answerSections = useMemo(() => parseAnswerSections(question?.answer ?? ''), [question?.answer])
  const aiSessions = aiChatSessionsQuery.data?.sessions ?? []
  const aiMessages = aiChatMessagesQuery.data?.messages ?? []
  const aiPanelLoading = aiChatSessionsQuery.isPending || (Boolean(activeAiSessionId) && aiChatMessagesQuery.isPending)
  const aiSending = sendAiMessageMutation.isPending || createAiSessionMutation.isPending

  useEffect(() => {
    if (!token) {
      setFavoriteState('idle')
      return
    }

    const favoriteQuestions = favoriteQuery.data?.questions ?? []
    const isFavorited = favoriteQuestions.some((item) => item.questionId === questionId)
    setFavoriteState(isFavorited ? 'favorited' : 'idle')
  }, [favoriteQuery.data?.questions, questionId, token])

  useEffect(() => {
    if (!activeAiSessionId && aiSessions.length) {
      setActiveAiSessionId(aiSessions[0].id)
    }
  }, [activeAiSessionId, aiSessions])

  useEffect(() => {
    setActiveAiSessionId(undefined)
    setAiDraft('')
  }, [questionId])

  useEffect(() => {
    if (activeTab !== 'answer' || !answerSections.length) {
      return
    }

    setActiveOutlineId((current) => current ?? answerSections[0]?.id)

    const sectionElements = answerSections
      .map((section) => document.getElementById(section.id))
      .filter(Boolean) as HTMLElement[]

    if (!sectionElements.length) {
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntries = entries
          .filter((entry) => entry.isIntersecting)
          .sort((left, right) => right.intersectionRatio - left.intersectionRatio)

        if (!visibleEntries.length) {
          return
        }

        setActiveOutlineId(visibleEntries[0].target.id)
      },
      {
        rootMargin: '-20% 0px -60% 0px',
        threshold: [0.15, 0.4, 0.7],
      },
    )

    sectionElements.forEach((element) => observer.observe(element))
    return () => observer.disconnect()
  }, [activeTab, answerSections])

  useEffect(() => {
    setSelectedAnswers({})
    setSubmitResults({})
  }, [questionId])


  function handleSendAiMessage() {
    const content = aiDraft.trim()
    if (!content) {
      message.warning('先输入一个追问')
      return
    }

    if (!token) {
      navigate(buildLoginPath(currentPath))
      return
    }

    sendAiMessageMutation.mutate(content)
  }

  const aiChatPanel = (
    <div className="ai-chat-panel ai-chat-panel--main">
      <div className="ai-chat-panel__header">
        <Space size={10}>
          <span className="ai-chat-panel__icon"><RobotOutlined /></span>
          <div>
            <Typography.Title level={3} style={{ margin: 0 }}>AI 助教追问</Typography.Title>
            <Typography.Text className="ai-chat-panel__caption">围绕当前题目连续提问，历史消息会作为上下文</Typography.Text>
          </div>
        </Space>
        {token ? (
          <Button
            icon={<PlusOutlined />}
            loading={createAiSessionMutation.isPending}
            onClick={() => createAiSessionMutation.mutate()}
          >
            新建对话
          </Button>
        ) : null}
      </div>

      {!token ? (
        <div className="ai-chat-panel__empty">
          <RobotOutlined />
          <Typography.Text strong>登录后可以围绕这道题连续追问</Typography.Text>
          <Button onClick={() => navigate(buildLoginPath(currentPath))} type="primary">去登录</Button>
        </div>
      ) : aiPanelLoading ? (
        <div className="ai-chat-panel__loading">
          <Spin />
          <Typography.Text>正在加载 AI 对话...</Typography.Text>
        </div>
      ) : (
        <>
          {aiSessions.length ? (
            <div className="ai-chat-session-row">
              {aiSessions.slice(0, 5).map((session) => (
                <button
                  className={`ai-chat-session-chip${activeAiSessionId === session.id ? ' ai-chat-session-chip--active' : ''}`}
                  key={session.id}
                  onClick={() => setActiveAiSessionId(session.id)}
                  type="button"
                >
                  {session.title || 'AI 对话'}
                </button>
              ))}
            </div>
          ) : (
            <div className="ai-chat-session-row ai-chat-session-row--empty">
              <Typography.Text>还没有对话，可以直接输入问题，或先新建一个对话。</Typography.Text>
              <Button
                icon={<PlusOutlined />}
                loading={createAiSessionMutation.isPending}
                onClick={() => createAiSessionMutation.mutate()}
                type="primary"
              >
                新建对话
              </Button>
            </div>
          )}

          <div className="ai-chat-messages">
            {aiMessages.length ? (
              aiMessages.map((item) => {
                const content = item.content || (item.status === 'failed' ? item.errorMessage ?? '' : '')
                return (
                  <div className={`ai-chat-message ai-chat-message--${item.role === 'user' ? 'user' : 'assistant'}`} key={item.id}>
                    <div className="ai-chat-message__meta">{item.role === 'user' ? '你' : 'AI 助教'}</div>
                    <div className="ai-chat-message__bubble">{renderAiMessageContent(item.role, content)}</div>
                  </div>
                )
              })
            ) : (
              <div className="ai-chat-panel__empty ai-chat-panel__empty--compact">
                <RobotOutlined />
                <Typography.Text>先问一个关于当前题目的问题</Typography.Text>
              </div>
            )}
          </div>

          <div className="ai-chat-composer">
            <Input.TextArea
              autoSize={{ minRows: 3, maxRows: 8 }}
              disabled={aiSending}
              onChange={(event) => setAiDraft(event.target.value)}
              onPressEnter={(event) => {
                if (!event.shiftKey) {
                  event.preventDefault()
                  handleSendAiMessage()
                }
              }}
              placeholder="输入你的追问，例如：这道题的核心考点是什么？"
              value={aiDraft}
            />
            <div className="ai-chat-composer__actions">
              <Typography.Text>Enter 发送，Shift + Enter 换行</Typography.Text>
              <Button
                disabled={!aiDraft.trim()}
                icon={<SendOutlined />}
                loading={aiSending}
                onClick={handleSendAiMessage}
                type="primary"
              >
                发送
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  )

  if (activeQuestionQuery.isPending) {
    return (
      <div className="reader-state-panel">
        <Spin size="large" />
        <Typography.Text strong>{token ? '正在加载完整题解...' : '正在加载题目预览...'}</Typography.Text>
        <Typography.Text style={{ color: '#6f7d94' }}>稍等一下，正在整理题目内容和题库目录。</Typography.Text>
      </div>
    )
  }

  if (questionErrorCopy) {
    return (
      <div className="reader-state-panel">
        <Result
          status={questionErrorCopy.status}
          title={questionErrorCopy.title}
          subTitle={questionErrorCopy.subTitle}
          extra={[
            <Button key="back" onClick={() => navigate('/question-banks')}>
              返回题库
            </Button>,
            token ? (
              <Button key="retry" onClick={() => activeQuestionQuery.refetch()} type="primary">
                重新加载
              </Button>
            ) : (
              <Button key="login" onClick={() => navigate(buildLoginPath(currentPath))} type="primary">
                去登录
              </Button>
            ),
          ]}
        />
      </div>
    )
  }

  return (
    <Space direction="vertical" size={24} style={{ width: '100%' }}>
      <div className="question-reader-layout question-reader-layout--wide">
        <aside className="reader-sidebar">
          <div className="reader-side-panel">
            <Input
              allowClear
              onChange={(event) => setSideKeyword(event.target.value)}
              placeholder="搜索题目"
              prefix={<SearchOutlined />}
              value={sideKeyword}
            />
            <div className="reader-list reader-list--plain">
              {bankQuestionListQuery.isPending && sourceQuestionBankId ? (
                <div className="reader-list__state">正在加载题库目录...</div>
              ) : bankQuestionListQuery.isError ? (
                <div className="reader-list__state">
                  <Typography.Text style={{ color: '#6f7d94' }}>目录加载失败</Typography.Text>
                  <Button onClick={() => bankQuestionListQuery.refetch()} size="small" type="link">
                    重试
                  </Button>
                </div>
              ) : sideQuestions.length ? (
                sideQuestions.map((item) => (
                <button
                  className={`reader-list__item${item.id === questionId ? ' reader-list__item--active' : ''}`}
                  key={item.id}
                  onClick={() =>
                    navigate(`/questions/${item.id}`, {
                      state: {
                        bankTitle: sourceQuestionBankTitle,
                        questionBankId: sourceQuestionBankId,
                        preview: item,
                        questionList: sideSource,
                      },
                    })
                  }
                  type="button"
                >
                  <Space direction="vertical" size={6} style={{ alignItems: 'flex-start', width: '100%' }}>
                    <Typography.Text strong style={{ color: '#1f2937' }}>
                      {item.title}
                    </Typography.Text>
                    <Typography.Text style={{ color: '#6f7d94' }}>{item.content || item.answer.slice(0, 42)}</Typography.Text>
                  </Space>
                </button>
                ))
              ) : (
                <div className="reader-list__state">当前没有可展示的题目</div>
              )}
            </div>
          </div>
        </aside>

        <section className="reader-main-surface">
          <Space direction="vertical" size={18} style={{ width: '100%' }}>
            <Typography.Text className="page-kicker">{token ? 'QUESTION DETAIL' : 'QUESTION PREVIEW'}</Typography.Text>
            <Typography.Title level={1} style={{ color: '#1f2937', fontSize: 42, lineHeight: 1.12, margin: 0 }}>
              {question?.title ?? '题目加载中'}
            </Typography.Title>

            <div className="reader-hero-meta">
              <Tag color="orange">{getDifficultyLabel(question?.difficulty ?? 0)}</Tag>
              {question?.isMemberOnly ? (
                <Tag color="blue" icon={<LockOutlined />}>会员题</Tag>
              ) : null}
              {sourceQuestionBankTitle ? <Tag color="geekblue">来自 {sourceQuestionBankTitle}</Tag> : null}
              {tags.map((tag) => (
                <Tag key={tag}>{tag}</Tag>
              ))}
            </div>

            <div className="reader-tabs reader-tabs--plain">
              <button
                className={`reader-tabs__item${activeTab === 'answer' ? ' reader-tabs__item--active' : ''}`}
                onClick={() => setActiveTab('answer')}
                type="button"
              >
                {token ? '推荐答案' : '题目预览'}
              </button>
              <button
                className={`reader-tabs__item${activeTab === 'test' ? ' reader-tabs__item--active' : ''}`}
                disabled={!token}
                onClick={() => token ? setActiveTab('test') : navigate(buildLoginPath(currentPath))}
                type="button"
              >
                测试一下
              </button>
            </div>

            {activeTab === 'answer' ? (
              !token ? (
                <div className="reader-preview-stack">
                  <div className="reader-preview-panel">
                    <Typography.Title level={3} style={{ margin: 0 }}>题目摘要</Typography.Title>
                    <Typography.Paragraph className="article-body" style={{ margin: 0 }}>
                      {question?.content || '当前题目暂时没有摘要，可以登录后查看完整题解。'}
                    </Typography.Paragraph>
                    <div className="reader-preview-lock">
                      <LockOutlined />
                      <Typography.Text strong>登录后查看完整题解、代码示例和自测题</Typography.Text>
                      <Button onClick={() => navigate(buildLoginPath(currentPath))} type="primary">去登录</Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="reader-article reader-article--roomy">
                  {answerSections.length ? (
                    <Space direction="vertical" size={28} style={{ width: '100%' }}>
                      {answerSections.map((section) => (
                        <section className="reader-article__section" id={section.id} key={section.id}>
                          <Typography.Title level={2} style={{ margin: '0 0 16px', fontSize: 22 }}>
                            {section.title}
                          </Typography.Title>
                          <div className="reader-article__content">{renderSectionBody(section.body)}</div>
                        </section>
                      ))}
                    </Space>
                  ) : (
                    <Typography.Paragraph className="article-body" style={{ margin: 0 }}>
                      当前还没有题解内容
                    </Typography.Paragraph>
                  )}
                </div>
              )
            ) : selfTestQuery.isPending ? (
              <Typography.Text style={{ color: '#7c879d' }}>正在加载自测题...</Typography.Text>
            ) : selfTests.length === 0 ? (
              <Empty description="当前题目还没有配置自测题" />
            ) : (
              <Space direction="vertical" size={18} style={{ width: '100%' }}>
                {selfTests.map((selfTest, index) => {
                  const selectedAnswer = selectedAnswers[selfTest.id]
                  const submitResult = submitResults[selfTest.id]
                  const isSubmitting = submitMutation.isPending && submitMutation.variables?.selfTestId === selfTest.id

                  return (
                    <div className="reader-test-card" key={selfTest.id}>
                      <Space direction="vertical" size={14} style={{ width: '100%' }}>
                        <Space align="start" direction="vertical" size={4}>
                          <Tag color="blue">自测 {index + 1}</Tag>
                          <Typography.Text strong>{selfTest.content}</Typography.Text>
                        </Space>

                        <Radio.Group
                          onChange={(event) => {
                            setSelectedAnswers((current) => ({
                              ...current,
                              [selfTest.id]: event.target.value,
                            }))
                          }}
                          style={{ width: '100%' }}
                          value={selectedAnswer}
                        >
                          <Space direction="vertical" size={10} style={{ width: '100%' }}>
                            {selfTest.options
                              .slice()
                              .sort((left, right) => left.sortOrder - right.sortOrder)
                              .map((option) => (
                                <Radio className="reader-test-option" key={option.id} value={option.optionKey}>
                                  {option.optionKey}. {option.content}
                                </Radio>
                              ))}
                          </Space>
                        </Radio.Group>

                        <Button
                          disabled={!selectedAnswer}
                          loading={isSubmitting}
                          onClick={() => submitMutation.mutate({ selfTestId: selfTest.id, selectedAnswer: selectedAnswer ?? '' })}
                          type="primary"
                        >
                          提交答案
                        </Button>

                        {submitResult ? (
                          <Card
                            className="surface-card"
                            style={{
                              background: submitResult.isCorrect === 1 ? 'rgba(47, 143, 107, 0.08)' : 'rgba(215, 107, 57, 0.08)',
                            }}
                          >
                            <Space direction="vertical" size={10} style={{ width: '100%' }}>
                              <Space>
                                {submitResult.isCorrect === 1 ? (
                                  <CheckCircleOutlined style={{ color: '#2f8f6b' }} />
                                ) : (
                                  <WarningOutlined style={{ color: '#d76b39' }} />
                                )}
                                <Typography.Text strong>{submitResult.isCorrect === 1 ? '回答正确' : '回答错误'}</Typography.Text>
                              </Space>
                              <Typography.Text>你的答案：{submitResult.selectedAnswer}</Typography.Text>
                              <Typography.Text>正确答案：{submitResult.correctAnswer}</Typography.Text>
                              <Typography.Paragraph style={{ color: '#5f6677', margin: 0 }}>{submitResult.explanation}</Typography.Paragraph>
                            </Space>
                          </Card>
                        ) : null}
                      </Space>
                    </div>
                  )
                })}
              </Space>
            )}

            {aiChatPanel}
          </Space>
        </section>

        <aside className="reader-aside">
          <div className="reader-side-panel reader-side-panel--sticky">
            <Space direction="vertical" size={18} style={{ width: '100%' }}>
              <div>
                <Typography.Title level={4} style={{ margin: 0 }}>目录</Typography.Title>
                <div className="reader-outline">
                  {questionQuery.isFetching ? (
                    <div className="reader-inline-loading">
                      <Spin />
                      <Typography.Text>正在刷新题解...</Typography.Text>
                    </div>
                  ) : answerSections.length ? (
                    answerSections.map((section) => (
                      <button
                        className={`reader-outline__item${activeOutlineId === section.id ? ' reader-outline__item--active' : ''}`}
                        key={section.id}
                        onClick={() => {
                          setActiveOutlineId(section.id)
                          document.getElementById(section.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                        }}
                        type="button"
                      >
                        {section.title}
                      </button>
                    ))
                  ) : (
                    <Typography.Text style={{ color: '#6f7d94' }}>{token ? '推荐答案' : '登录后查看完整目录'}</Typography.Text>
                  )}
                </div>
              </div>

              <div>
                <Typography.Title level={4} style={{ margin: 0 }}>学习动作</Typography.Title>
                <Space direction="vertical" size={10} style={{ marginTop: 12, width: '100%' }}>
                  {token ? (
                    <>
                      <Button icon={<HeartOutlined />} loading={favoriteMutation.isPending} onClick={() => favoriteMutation.mutate()} type={favoriteState === 'favorited' ? 'primary' : 'default'}>
                        {favoriteState === 'favorited' ? '已收藏' : '加入收藏'}
                      </Button>
                      <Button icon={<ReadOutlined />} onClick={() => setActiveTab('test')}>
                        去做自测
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button icon={<LoginOutlined />} onClick={() => navigate(buildLoginPath(currentPath))} type="primary">
                        登录查看完整题解
                      </Button>
                      <Button onClick={() => navigate(buildLoginPath(currentPath))}>登录后做自测和收藏</Button>
                    </>
                  )}
                </Space>
              </div>

            </Space>
          </div>
        </aside>
      </div>
    </Space>
  )
}
