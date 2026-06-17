import { useMemo, useState } from 'react'

import { useQuery } from '@tanstack/react-query'
import { BookOutlined, LockOutlined, RightOutlined, SearchOutlined } from '@ant-design/icons'
import { Empty, Input, Select, Space, Tag, Typography } from 'antd'
import { useNavigate, useParams } from 'react-router-dom'

import { getQuestionBankById, getQuestionsByBankId } from '@/shared/api/question-bank'
import { useAuthStore } from '@/shared/store/auth-store'

function getDifficultyLabel(difficulty: number) {
  return ['未知', '简单', '中等', '困难'][difficulty] ?? '未知'
}

export function QuestionBankDetailPage() {
  const navigate = useNavigate()
  const token = useAuthStore((state) => state.token)
  const params = useParams()
  const questionBankId = params.questionBankId ?? ''
  const [keyword, setKeyword] = useState('')
  const [difficulty, setDifficulty] = useState<number | undefined>()

  const questionBankQuery = useQuery({
    queryKey: ['question-bank-detail', questionBankId],
    queryFn: () => getQuestionBankById(questionBankId),
    enabled: Boolean(questionBankId),
  })

  const questionListQuery = useQuery({
    queryKey: ['question-bank-questions', questionBankId],
    queryFn: () => getQuestionsByBankId(questionBankId),
    enabled: Boolean(questionBankId),
  })

  const bank = questionBankQuery.data
  const questions = questionListQuery.data?.questionList ?? []
  const filteredQuestions = useMemo(
    () =>
      questions.filter((question) => {
        const matchesKeyword = keyword.trim()
          ? question.title.toLowerCase().includes(keyword.trim().toLowerCase()) ||
            (question.content ?? '').toLowerCase().includes(keyword.trim().toLowerCase())
          : true
        const matchesDifficulty = difficulty ? question.difficulty === difficulty : true
        return matchesKeyword && matchesDifficulty
      }),
    [difficulty, keyword, questions],
  )

  return (
    <Space direction="vertical" size={28} style={{ width: '100%' }}>
      <section className="bank-hero">
        <div className="bank-hero__cover">
          {bank?.picture ? <img alt={bank.title} src={bank.picture} /> : <BookOutlined style={{ fontSize: 42 }} />}
        </div>

        <div className="bank-hero__content">
          <Typography.Text className="page-kicker">QUESTION BANK</Typography.Text>
          <Typography.Title level={1} style={{ fontSize: 42, lineHeight: 1.1, margin: '10px 0 0' }}>
            {bank?.title ?? '题库加载中'}
          </Typography.Title>
          <Typography.Paragraph style={{ color: '#5f6b85', fontSize: 15, lineHeight: 1.9, margin: '16px 0 0' }}>
            {bank?.description || '这本题库还没有写简介，但你已经可以从目录里选择题目开始阅读。'}
          </Typography.Paragraph>

          <div className="bank-hero__meta">
            <Tag color="blue">题目 {questions.length} 道</Tag>
            <Tag color="gold">先从目录开始</Tag>
            {!token ? <Tag color="orange">题目详情登录后完整查看</Tag> : null}
          </div>
        </div>
      </section>

      <section className="bank-table-surface">
        <div className="bank-table__header">
          <div>
            <h2 className="page-section-title" style={{ fontSize: 28 }}>
              题目目录
            </h2>
            <p className="page-section-caption">先浏览目录，再进入题目详情继续学习。</p>
          </div>

          <div className="bank-table__filters">
            <Input
              allowClear
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="搜索题目"
              prefix={<SearchOutlined />}
              style={{ width: 220 }}
              value={keyword}
            />
            <Select
              allowClear
              onChange={(value) => setDifficulty(value == null ? undefined : Number(value))}
              options={[
                { label: '简单', value: 1 },
                { label: '中等', value: 2 },
                { label: '困难', value: 3 },
              ]}
              placeholder="难度"
              style={{ width: 120 }}
              value={difficulty}
            />
          </div>
        </div>

        {questionListQuery.isPending ? (
          <div className="table-empty">正在加载题目列表...</div>
        ) : filteredQuestions.length === 0 ? (
          <div className="table-empty">
            <Empty description="当前题库下还没有题目" />
          </div>
        ) : (
          <div className="bank-directory">
            {filteredQuestions.map((question, index) => (
              <button
                className="bank-directory__item"
                key={question.id}
                onClick={() => {
                  navigate(`/questions/${question.id}`, {
                    state: {
                      preview: question,
                      questionList: filteredQuestions,
                      questionBankId,
                      bankTitle: bank?.title,
                    },
                  })
                }}
                type="button"
              >
                <div className="bank-directory__index">
                  {String(index + 1).padStart(2, '0')}
                </div>

                <div className="bank-directory__main">
                  <Typography.Text className="bank-directory__title" strong>
                    {question.title}
                  </Typography.Text>
                  <Typography.Text className="bank-directory__summary">
                    {question.content || question.answer.slice(0, 110) || '暂无摘要'}
                  </Typography.Text>
                </div>

                <div className="bank-directory__meta">
                  <Tag color="orange">{getDifficultyLabel(question.difficulty)}</Tag>
                  {question.isMemberOnly ? (
                    <Tag color="blue" icon={<LockOutlined />}>
                      会员题
                    </Tag>
                  ) : (
                    <Tag>公开题</Tag>
                  )}
                </div>

                <div className="bank-directory__action">
                  <Typography.Text>{token ? '进入详情' : '登录后查看详情'}</Typography.Text>
                  <RightOutlined />
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </Space>
  )
}
