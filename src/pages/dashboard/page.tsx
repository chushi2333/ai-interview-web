import dayjs from 'dayjs'
import { useQuery } from '@tanstack/react-query'
import { BookOutlined, HeartOutlined, RightOutlined, SearchOutlined, WarningOutlined } from '@ant-design/icons'
import { Button, Space, Typography } from 'antd'
import { useNavigate } from 'react-router-dom'

import { getQuestionBankList } from '@/shared/api/question-bank'
import { getFavoriteQuestions, getSignInRecords, getSignInStat, getWrongBookList } from '@/shared/api/study'

export function DashboardPage() {
  const navigate = useNavigate()
  const currentYear = dayjs().year()

  const signInStatQuery = useQuery({ queryKey: ['sign-in-stat'], queryFn: getSignInStat })
  const signInRecordsQuery = useQuery({
    queryKey: ['sign-in-records', currentYear],
    queryFn: () => getSignInRecords(currentYear),
  })
  const favoriteQuery = useQuery({ queryKey: ['favorites'], queryFn: getFavoriteQuestions })
  const wrongBookQuery = useQuery({ queryKey: ['wrong-book'], queryFn: getWrongBookList })
  const questionBankQuery = useQuery({ queryKey: ['question-banks'], queryFn: getQuestionBankList })

  const signInStat = signInStatQuery.data
  const signInRecords = signInRecordsQuery.data?.signedDates ?? []
  const favoriteItems = favoriteQuery.data?.questions ?? []
  const wrongBookItems = wrongBookQuery.data?.questions ?? []
  const banks = questionBankQuery.data?.questionBankList ?? []

  const recentSignInCount = signInRecords.filter((item) => dayjs(item).isAfter(dayjs().subtract(6, 'day'))).length

  return (
    <div className="landing-shell">
      <section className="landing-hero">
        <div className="landing-hero__copy">
          <Typography.Text className="page-kicker">CONTINUE LEARNING</Typography.Text>
          <Typography.Title className="landing-hero__title" level={1}>
            从题库继续，
            <br />
            再把收藏和错题顺手复盘掉。
          </Typography.Title>
          <Typography.Paragraph className="landing-hero__caption">
            登录后还是从题库、题目和复习清单继续，不切去另一套后台首页。今天先决定学哪本题库，再决定要不要先搜题、看收藏还是回看错题。
          </Typography.Paragraph>

          <Space className="landing-hero__actions" size={12} wrap>
            <Button onClick={() => navigate('/question-banks')} size="large" type="primary">
              去题库继续刷题
            </Button>
            <Button onClick={() => navigate('/search')} size="large">
              搜索一个知识点
            </Button>
            <Button onClick={() => navigate('/archive')} size="large" type="text">
              打开学习档案 <RightOutlined />
            </Button>
          </Space>

          <div className="landing-focus-grid">
            <div className="landing-focus-chip landing-focus-chip--static">
              <span className="landing-focus-chip__title">连续签到</span>
              <span className="landing-focus-chip__subtitle">{signInStat?.currentStreak ?? 0} 天</span>
            </div>
            <div className="landing-focus-chip landing-focus-chip--static">
              <span className="landing-focus-chip__title">近 7 天</span>
              <span className="landing-focus-chip__subtitle">签到 {recentSignInCount} 次</span>
            </div>
            <div className="landing-focus-chip landing-focus-chip--static">
              <span className="landing-focus-chip__title">收藏</span>
              <span className="landing-focus-chip__subtitle">{favoriteItems.length} 道题</span>
            </div>
            <div className="landing-focus-chip landing-focus-chip--static">
              <span className="landing-focus-chip__title">错题</span>
              <span className="landing-focus-chip__subtitle">{wrongBookItems.length} 道待复盘</span>
            </div>
          </div>
        </div>

        <div className="landing-hero__rail">
          <div className="hero-note hero-note--compact">
            <Typography.Text className="hero-note__eyebrow">今日建议</Typography.Text>
            <Typography.Title level={3} style={{ margin: 0 }}>
              先从题库开始，
              <br />
              再回看错题和收藏。
            </Typography.Title>
            <Typography.Paragraph>
              当前有 {banks.length} 本题库可继续学习，收藏里有 {favoriteItems.length} 道题，错题本里还有 {wrongBookItems.length} 道题待复盘。
            </Typography.Paragraph>
          </div>

          <div className="landing-rail-stats">
            <button className="landing-rail-stats__item landing-rail-stats__item--button" onClick={() => navigate('/favorites')} type="button">
              <span>先回看</span>
              <strong>收藏夹</strong>
            </button>
            <button className="landing-rail-stats__item landing-rail-stats__item--button" onClick={() => navigate('/archive')} type="button">
              <span>需要复盘</span>
              <strong>错题本</strong>
            </button>
            <button className="landing-rail-stats__item landing-rail-stats__item--button" onClick={() => navigate('/archive')} type="button">
              <span>学习状态</span>
              <strong>签到轨迹</strong>
            </button>
          </div>
        </div>
      </section>

      <section className="landing-section">
        <div className="landing-section__header">
          <h2 className="page-section-title">继续学习</h2>
          <p className="page-section-caption">还是从题库开始，不再单独做一套仪表盘式首页。</p>
        </div>

        <div className="landing-bank-list">
          {banks.slice(0, 4).map((bank) => (
            <button className="landing-bank-row" key={bank.id} onClick={() => navigate(`/question-banks/${bank.id}`)} type="button">
              <div className="landing-bank-row__icon">
                <BookOutlined />
              </div>
              <div className="landing-bank-row__main">
                <Typography.Title level={4} style={{ margin: 0 }}>
                  {bank.title}
                </Typography.Title>
                <Typography.Text style={{ color: '#5f6b85' }}>
                  {bank.description || '这本题库已经可以继续作为今天的学习入口。'}
                </Typography.Text>
              </div>
              <div className="landing-bank-row__action">进入题库</div>
            </button>
          ))}
        </div>
      </section>

      <section className="landing-strip">
        <button className="landing-strip__item landing-strip__item--button" onClick={() => navigate('/favorites')} type="button">
          <HeartOutlined />
          <div>
            <Typography.Text strong>收藏夹</Typography.Text>
            <Typography.Paragraph>已收藏 {favoriteItems.length} 道题，适合做第二轮精读和背诵。</Typography.Paragraph>
          </div>
        </button>
        <button className="landing-strip__item landing-strip__item--button" onClick={() => navigate('/archive')} type="button">
          <WarningOutlined />
          <div>
            <Typography.Text strong>错题本</Typography.Text>
            <Typography.Paragraph>当前还有 {wrongBookItems.length} 道题没有完全掌握，适合先复盘。</Typography.Paragraph>
          </div>
        </button>
      </section>

      <section className="landing-section">
        <div className="landing-section__header">
          <h2 className="page-section-title">快速入口</h2>
          <p className="page-section-caption">去题库、搜题、看收藏，动作都在这里。</p>
        </div>

        <div className="landing-actions-row">
          <Button icon={<BookOutlined />} onClick={() => navigate('/question-banks')} size="large" type="primary">
            去题库书架
          </Button>
          <Button icon={<SearchOutlined />} onClick={() => navigate('/search')} size="large">
            搜索题目
          </Button>
          <Button icon={<HeartOutlined />} onClick={() => navigate('/favorites')} size="large">
            我的收藏
          </Button>
          <Button icon={<WarningOutlined />} onClick={() => navigate('/archive')} size="large">
            学习档案
          </Button>
        </div>
      </section>
    </div>
  )
}
