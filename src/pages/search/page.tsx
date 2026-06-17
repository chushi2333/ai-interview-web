import { useState } from 'react'

import { useQuery } from '@tanstack/react-query'
import { RightOutlined, SearchOutlined } from '@ant-design/icons'
import { Button, Col, Empty, Row, Select, Space, Tag, Typography } from 'antd'
import { useNavigate } from 'react-router-dom'

import { searchQuestions } from '@/shared/api/search'

export function SearchPage() {
  const navigate = useNavigate()
  const [keyword, setKeyword] = useState('')
  const [difficulty, setDifficulty] = useState<number | undefined>()
  const [submittedParams, setSubmittedParams] = useState<{
    keyword: string
    difficulty?: number
  } | null>(null)

  const searchQuery = useQuery({
    queryKey: ['question-search', submittedParams],
    queryFn: () =>
      searchQuestions({
        keyword: submittedParams?.keyword ?? '',
        difficulty: submittedParams?.difficulty,
      }),
    enabled: Boolean(submittedParams?.keyword),
  })

  function handleSearch() {
    if (!keyword.trim()) {
      return
    }

    setSubmittedParams({
      keyword: keyword.trim(),
      difficulty,
    })
  }

  const resultItems = searchQuery.data?.questionList ?? []

  return (
    <Space direction="vertical" size={24} style={{ width: '100%' }}>
      <div style={{ maxWidth: 760 }}>
        <h1 className="page-section-title">搜索练习</h1>
        <p className="page-section-caption">输入一个知识点，直接找到对应题目继续练。</p>
      </div>

      <section className="surface-card search-stage">
        <Space direction="vertical" size={20} style={{ width: '100%' }}>
          <div>
            <Typography.Text className="page-kicker">SEARCH</Typography.Text>
            <Typography.Title level={3} style={{ fontSize: 28, margin: '10px 0 0' }}>
              搜你今天想补的题。
            </Typography.Title>
          </div>

          <Row gutter={[16, 16]}>
            <Col span={16}>
              <label className="search-keyword-field">
                <SearchOutlined className="search-keyword-field__icon" />
                <input
                  className="search-keyword-field__input"
                  placeholder="例如：Redis 持久化、RabbitMQ 死信队列"
                  value={keyword}
                  onChange={(event) => setKeyword(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      handleSearch()
                    }
                  }}
                />
              </label>
            </Col>
            <Col span={4}>
              <Select
                options={[
                  { label: '全部难度', value: 'all' },
                  { label: '简单', value: '1' },
                  { label: '中等', value: '2' },
                  { label: '困难', value: '3' },
                ]}
                size="large"
                style={{ width: '100%' }}
                defaultValue="all"
                onChange={(value) => setDifficulty(value === 'all' ? undefined : Number(value))}
              />
            </Col>
            <Col span={4}>
              <Button block size="large" type="primary" onClick={handleSearch}>
                搜索题目
              </Button>
            </Col>
          </Row>
        </Space>
      </section>

      <section className="search-results">
        <Space direction="vertical" size={18} style={{ width: '100%' }}>
          <div>
            <Typography.Title level={4} style={{ margin: 0 }}>
              命中的题目
            </Typography.Title>
            <Typography.Text style={{ color: '#6f7d94' }}>
              {submittedParams ? `关键词：${submittedParams.keyword}` : '结果会显示在这里'}
            </Typography.Text>
          </div>

          {!submittedParams ? (
            <Empty description="先输入一个关键词开始搜索" />
          ) : searchQuery.isPending ? (
            <Typography.Text style={{ color: '#7c879d' }}>正在搜索...</Typography.Text>
          ) : resultItems.length ? (
            <div className="search-result-list">
              {resultItems.map((item) => (
                <button
                  className="search-result-row"
                  key={item.id}
                  onClick={() =>
                    navigate(`/questions/${item.id}`, {
                      state: {
                        bankTitle: item.questionBankTitle,
                        questionBankId: item.questionBankId,
                        preview: {
                          ...item,
                          tags: JSON.stringify(item.tags),
                          createTime: item.createdAt,
                          updateTime: item.createdAt,
                          editTime: null,
                          isDelete: 0,
                        },
                      },
                    })
                  }
                  type="button"
                >
                  <div className="search-result-row__main">
                    <Typography.Title level={5} style={{ margin: 0 }}>
                      {item.title}
                    </Typography.Title>
                    <Typography.Paragraph style={{ color: '#666d7e', margin: 0 }}>
                      {item.content || item.answer?.slice(0, 120) || '暂无摘要'}
                    </Typography.Paragraph>
                  </div>

                  <div className="search-result-row__meta">
                    <Space wrap>
                        {item.tags.map((tagItem) => (
                          <Tag key={tagItem} color="orange">
                            {tagItem}
                          </Tag>
                        ))}
                      {item.questionBankTitle ? <Tag color="geekblue">来自 {item.questionBankTitle}</Tag> : null}
                      <Tag>{['未知', '简单', '中等', '困难'][item.difficulty] ?? '未知'}</Tag>
                      {item.isMemberOnly ? <Tag color="blue">会员题</Tag> : null}
                    </Space>
                  </div>

                  <div className="search-result-row__action">
                    <Typography.Text>进入题目</Typography.Text>
                    <RightOutlined />
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <Empty description="没有搜索到匹配题目" />
          )}
        </Space>
      </section>
    </Space>
  )
}
