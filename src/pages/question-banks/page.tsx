import { useQuery } from '@tanstack/react-query'
import { BookOutlined, PictureOutlined, RightOutlined } from '@ant-design/icons'
import { Empty, Skeleton, Space, Typography } from 'antd'
import { useNavigate } from 'react-router-dom'

import { getQuestionBankList } from '@/shared/api/question-bank'

export function QuestionBanksPage() {
  const navigate = useNavigate()
  const questionBankQuery = useQuery({
    queryKey: ['question-banks'],
    queryFn: getQuestionBankList,
  })

  const banks = questionBankQuery.data?.questionBankList ?? []

  return (
    <Space direction="vertical" size={24} style={{ width: '100%' }}>
      <div style={{ maxWidth: 760 }}>
        <h1 className="page-section-title">题库书架</h1>
        <p className="page-section-caption">
          从一本题库开始，顺着目录继续往下看题目和题解。
        </p>
      </div>

      {questionBankQuery.isPending ? (
        <div className="surface-card section-card">
          <Skeleton active paragraph={{ rows: 8 }} />
        </div>
      ) : banks.length === 0 ? (
        <div className="surface-card section-card">
          <Empty description="当前还没有题库数据" />
        </div>
      ) : (
        <div className="library-grid">
          {banks.map((bank, index) => (
            <button className="book-bank-card" key={bank.id} onClick={() => navigate(`/question-banks/${bank.id}`)} type="button">
              <div className="book-bank-cover">
                {bank.picture ? (
                  <img alt={bank.title} src={bank.picture} />
                ) : (
                  <Space direction="vertical" size={10}>
                    <BookOutlined style={{ fontSize: 26 }} />
                    <Typography.Text style={{ color: 'rgba(31,36,48,0.52)' }}>专题 {index + 1}</Typography.Text>
                  </Space>
                )}
              </div>

              <Space direction="vertical" size={12} style={{ width: '100%' }}>
                <div className="rail-item__meta">
                  <PictureOutlined />
                  <span>{bank.picture ? '题库封面' : '默认封面'}</span>
                </div>
                <Typography.Title level={4} style={{ fontSize: 24, margin: 0 }}>
                  {bank.title}
                </Typography.Title>
                <Typography.Paragraph style={{ color: '#5f6b85', margin: 0 }}>
                  {bank.description || '这本题库还没有写简介，但已经可以作为一个明确的学习入口。'}
                </Typography.Paragraph>
              </Space>

              <div className="book-bank-card__action">
                <span>打开题库</span>
                <RightOutlined />
              </div>
            </button>
          ))}
        </div>
      )}
    </Space>
  )
}
