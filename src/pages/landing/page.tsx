import { ArrowRightOutlined, BookOutlined, CheckCircleOutlined, SearchOutlined } from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import { Button, Empty, Skeleton, Space, Typography } from 'antd'
import { useNavigate } from 'react-router-dom'

import { getQuestionBankList } from '@/shared/api/question-bank'
import { useAuthStore } from '@/shared/store/auth-store'

export function LandingPage() {
  const navigate = useNavigate()
  const token = useAuthStore((state) => state.token)
  const questionBankQuery = useQuery({
    queryKey: ['question-banks', 'landing'],
    queryFn: getQuestionBankList,
  })
  const banks = questionBankQuery.data?.questionBankList ?? []
  const focusAreas = banks.slice(0, 4)

  return (
    <div className="landing-shell">
      <section className="landing-hero">
        <div className="landing-hero__copy">
          <Typography.Text className="page-kicker">INTERVIEW PREP</Typography.Text>
          <Typography.Title className="landing-hero__title" level={1}>
            面试题库、
            <br />
            题解和自测都从这里开始。
          </Typography.Title>
          <Typography.Paragraph className="landing-hero__caption">
            先公开浏览题库和题目目录，再决定今天要补哪一组知识点。登录后继续查看完整题解、做自测、同步收藏和错题。
          </Typography.Paragraph>

          <Space size={12} wrap className="landing-hero__actions">
            <Button onClick={() => navigate('/question-banks')} size="large" type="primary">
              打开题库
            </Button>
            <Button onClick={() => navigate(token ? '/search' : '/login')} size="large">
              直接搜题
            </Button>
            {token ? (
              <Button onClick={() => navigate('/learn')} size="large" type="text">
                继续学习 <ArrowRightOutlined />
              </Button>
            ) : (
              <Button onClick={() => navigate('/login')} size="large" type="text">
                登录后同步学习记录 <ArrowRightOutlined />
              </Button>
            )}
          </Space>

          <div className="landing-focus-grid">
            {focusAreas.length ? focusAreas.map((bank) => (
              <button className="landing-focus-chip" key={bank.id} onClick={() => navigate(`/question-banks/${bank.id}`)} type="button">
                <span className="landing-focus-chip__title">{bank.title}</span>
                <span className="landing-focus-chip__subtitle">题库专题 / 目录学习</span>
              </button>
            )) : (
              <button className="landing-focus-chip" onClick={() => navigate('/question-banks')} type="button">
                <span className="landing-focus-chip__title">题库准备中</span>
                <span className="landing-focus-chip__subtitle">稍后从题库页开始</span>
              </button>
            )}
          </div>
        </div>

        <div className="landing-hero__rail">
          <div className="hero-note hero-note--compact">
            <Typography.Text className="hero-note__eyebrow">公开浏览</Typography.Text>
            <Typography.Title level={3} style={{ margin: 0 }}>
              先看题库和目录，
              <br />
              再决定从哪开始。
            </Typography.Title>
            <Typography.Paragraph>
              未登录时也能先浏览题库和题目目录，确认今天的学习路径。
            </Typography.Paragraph>
          </div>

          <div className="landing-rail-stats">
            <div className="landing-rail-stats__item">
              <span>公开浏览</span>
              <strong>题库 / 目录</strong>
            </div>
            <div className="landing-rail-stats__item">
              <span>登录后解锁</span>
              <strong>题解 / 自测</strong>
            </div>
            <div className="landing-rail-stats__item">
              <span>自动沉淀</span>
              <strong>收藏 / 错题</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-section">
        <div className="landing-section__header">
          <h2 className="page-section-title">{token ? '继续刷题' : '热门题库'}</h2>
          <p className="page-section-caption">从一组专题开始，往下走到题目详情、自测和复习记录。</p>
        </div>

        <div className="landing-bank-list">
          {questionBankQuery.isPending ? (
            <div className="surface-card section-card">
              <Skeleton active paragraph={{ rows: 3 }} />
            </div>
          ) : banks.length === 0 ? (
            <div className="surface-card section-card">
              <Empty description="当前还没有可学习的题库" />
            </div>
          ) : banks.map((bank) => (
            <button className="landing-bank-row" key={bank.id} onClick={() => navigate(`/question-banks/${bank.id}`)} type="button">
              <div className="landing-bank-row__icon">
                {bank.picture ? <img alt={bank.title} src={bank.picture} /> : <BookOutlined />}
              </div>
              <div className="landing-bank-row__main">
                <Typography.Title level={4} style={{ margin: 0 }}>
                  {bank.title}
                </Typography.Title>
                <Typography.Text style={{ color: '#5f6b85' }}>
                  {bank.description || '这本题库已经可以继续作为今天的学习入口。'}
                </Typography.Text>
              </div>
              <div className="landing-bank-row__action">{token ? '继续学习' : '打开题库'}</div>
            </button>
          ))}
        </div>
      </section>

      <section className="landing-strip">
        <div className="landing-strip__item">
          <SearchOutlined />
          <div>
            <Typography.Text strong>直接搜题</Typography.Text>
            <Typography.Paragraph>如果只想补一个点，直接从搜索入口开始更快。</Typography.Paragraph>
          </div>
        </div>
        <div className="landing-strip__item">
          <CheckCircleOutlined />
          <div>
            <Typography.Text strong>{token ? '继续复盘' : '登录后去做自测'}</Typography.Text>
            <Typography.Paragraph>
              {token ? '错题、收藏和签到都会继续沉淀在学习档案里。' : '看完题解后马上验证，错题和收藏才真正有价值。'}
            </Typography.Paragraph>
          </div>
        </div>
      </section>
    </div>
  )
}
