import { useState } from 'react'

import { useMutation, useQuery } from '@tanstack/react-query'
import { App, Button, Card, Empty, Space, Tag, Typography } from 'antd'
import dayjs from 'dayjs'
import { useNavigate } from 'react-router-dom'

import {
  getFavoriteQuestions,
  getQuestionPracticeRecords,
  getQuestionViewRecords,
  getSignInRecords,
  getSignInStat,
  getUserStudyRecords,
  getWrongBookList,
  signIn,
} from '@/shared/api/study'

type StudyPageProps = {
  tab?: 'overview' | 'favorites' | 'wrong-book'
}

function buildHeatmap(currentYear: number, signedDates: string[]) {
  const signedDateSet = new Set(signedDates)
  const heatmapStart = dayjs(`${currentYear}-01-01`).startOf('week')
  const heatmapEnd = dayjs(`${currentYear}-12-31`).endOf('week')
  const days: { date: string; level: 0 | 1; label: string; inYear: boolean }[] = []

  let cursor = heatmapStart
  while (cursor.isBefore(heatmapEnd) || cursor.isSame(heatmapEnd, 'day')) {
    const dateText = cursor.format('YYYY-MM-DD')
    days.push({
      date: dateText,
      level: signedDateSet.has(dateText) ? 1 : 0,
      label: cursor.format('M月D日'),
      inYear: cursor.year() === currentYear,
    })
    cursor = cursor.add(1, 'day')
  }

  const weeks: typeof days[] = []
  for (let index = 0; index < days.length; index += 7) {
    weeks.push(days.slice(index, index + 7))
  }

  const monthMarkers = weeks
    .map((week, weekIndex) => {
      const firstDayInMonth = week.find((day) => day.inYear && day.date.endsWith('-01'))
      if (!firstDayInMonth) {
        return null
      }

      return {
        weekIndex,
        label: `${dayjs(firstDayInMonth.date).month() + 1}月`,
      }
    })
    .filter(Boolean) as { weekIndex: number; label: string }[]

  return { weeks, monthMarkers }
}

function SectionHeader({ title, caption }: { title: string; caption: string }) {
  return (
    <div>
      <h1 className="page-section-title">{title}</h1>
      <p className="page-section-caption">{caption}</p>
    </div>
  )
}

export function StudyPage({ tab = 'overview' }: StudyPageProps) {
  const { message } = App.useApp()
  const navigate = useNavigate()
  const isFavoriteView = tab === 'favorites'
  const isWrongBookView = tab === 'wrong-book'
  const currentYear = dayjs().year()
  const [selectedDate, setSelectedDate] = useState(dayjs().format('YYYY-MM-DD'))

  const signInStatQuery = useQuery({ queryKey: ['sign-in-stat'], queryFn: getSignInStat })
  const signInRecordsQuery = useQuery({
    queryKey: ['sign-in-records', currentYear],
    queryFn: () => getSignInRecords(currentYear),
  })
  const wrongBookQuery = useQuery({ queryKey: ['wrong-book'], queryFn: getWrongBookList })
  const favoriteQuery = useQuery({ queryKey: ['favorites'], queryFn: getFavoriteQuestions })
  const viewRecordQuery = useQuery({ queryKey: ['question-view-records', 'archive'], queryFn: () => getQuestionViewRecords(10) })
  const practiceRecordQuery = useQuery({ queryKey: ['question-practice-records', 'archive'], queryFn: () => getQuestionPracticeRecords(10) })
  const studyRecordsQuery = useQuery({
    queryKey: ['user-study-records', selectedDate],
    queryFn: () => getUserStudyRecords(selectedDate),
  })

  const signInMutation = useMutation({
    mutationFn: signIn,
    onSuccess: () => {
      message.success('签到成功')
      signInStatQuery.refetch()
      signInRecordsQuery.refetch()
    },
    onError: (error) => {
      message.error(error instanceof Error ? error.message : '签到失败')
    },
  })

  const signInStat = signInStatQuery.data
  const wrongBookItems = wrongBookQuery.data?.questions ?? []
  const favoriteItems = favoriteQuery.data?.questions ?? []
  const viewRecordItems = viewRecordQuery.data?.records ?? []
  const practiceRecordItems = practiceRecordQuery.data?.records ?? []
  const selectedViewRecords = studyRecordsQuery.data?.viewRecords ?? []
  const selectedPracticeRecords = studyRecordsQuery.data?.practiceRecords ?? []
  const heatmap = buildHeatmap(currentYear, signInRecordsQuery.data?.signedDates ?? [])

  if (isWrongBookView) {
    return (
      <Space direction="vertical" size={24} style={{ width: '100%' }}>
        <SectionHeader title="错题本" caption="需要回看的题目。" />
        <Card className="surface-card section-card">
          {wrongBookQuery.isPending ? (
            <Typography.Text style={{ color: '#7c879d' }}>正在加载错题本...</Typography.Text>
          ) : wrongBookItems.length ? (
            <Space direction="vertical" size={14} style={{ width: '100%' }}>
              {wrongBookItems.map((item) => (
                <div key={item.recordId} className="study-note-card">
                  <Space style={{ justifyContent: 'space-between', width: '100%' }}>
                    <Space direction="vertical" size={8}>
                      <Typography.Text strong>{item.questionTitle}</Typography.Text>
                      <Typography.Text style={{ color: '#5c6784' }}>{item.selfTestContent}</Typography.Text>
                      <Space wrap>
                        <Tag color="error">错误 {item.wrongCount} 次</Tag>
                        <Tag color="blue">正确答案 {item.correctAnswer}</Tag>
                      </Space>
                    </Space>
                    <Space direction="vertical" size={8} style={{ alignItems: 'flex-end' }}>
                      <Button type="link" onClick={() => navigate(`/questions/${item.questionId}`)}>
                        去重做
                      </Button>
                      {item.questionBankTitle ? <Tag color="geekblue">来自 {item.questionBankTitle}</Tag> : null}
                    </Space>
                  </Space>
                </div>
              ))}
            </Space>
          ) : (
            <Empty description="当前没有错题" />
          )}
        </Card>
      </Space>
    )
  }

  if (isFavoriteView) {
    return (
      <Space direction="vertical" size={24} style={{ width: '100%' }}>
        <SectionHeader title="收藏夹" caption="收藏的题目。" />
        <Card className="surface-card section-card">
          {favoriteQuery.isPending ? (
            <Typography.Text style={{ color: '#7c879d' }}>正在加载收藏...</Typography.Text>
          ) : favoriteItems.length ? (
            <Space direction="vertical" size={14} style={{ width: '100%' }}>
              {favoriteItems.map((item) => (
                <div key={item.id} className="study-note-card">
                  <Space style={{ justifyContent: 'space-between', width: '100%' }}>
                    <Space direction="vertical" size={8}>
                      <Typography.Text strong>{item.questionTitle}</Typography.Text>
                      <Space wrap>
                        {item.questionBankTitle ? <Tag color="geekblue">来自 {item.questionBankTitle}</Tag> : null}
                        <Tag color="orange">题目 ID {item.questionId}</Tag>
                        <Tag>难度 {item.questionDifficulty}</Tag>
                      </Space>
                    </Space>
                    <Button type="link" onClick={() => navigate(`/questions/${item.questionId}`)}>
                      去学习
                    </Button>
                  </Space>
                </div>
              ))}
            </Space>
          ) : (
            <Empty description="当前没有收藏题目" />
          )}
        </Card>
      </Space>
    )
  }

  return (
    <Space direction="vertical" size={28} style={{ width: '100%' }}>
      <div className="archive-topbar">
        <div>
          <h1 className="page-section-title">学习档案</h1>
          <p className="page-section-caption">签到、错题和收藏。</p>
        </div>

        <div className="archive-topbar__side">
          <div className="archive-strip">
            <div className="archive-strip__item">
              <span className="archive-strip__label">今日</span>
              <strong className="archive-strip__value">
                {signInStat?.signedToday ? '已签到' : '未签到'}
              </strong>
            </div>

            <div className="archive-strip__item">
              <span className="archive-strip__label">连续</span>
              <strong className="archive-strip__value">{signInStat?.currentStreak ?? 0} 天</strong>
            </div>

            <div className="archive-strip__item">
              <span className="archive-strip__label">本月</span>
              <strong className="archive-strip__value">{signInStat?.currentMonthSignDays ?? 0} 天</strong>
            </div>

            <div className="archive-strip__item">
              <span className="archive-strip__label">累计</span>
              <strong className="archive-strip__value">{signInStat?.totalSignDays ?? 0} 天</strong>
            </div>
          </div>

          <Button loading={signInMutation.isPending} onClick={() => signInMutation.mutate()} type="primary">
            {signInStat?.signedToday ? '今日已签到' : '立即签到'}
          </Button>
        </div>
      </div>

      <section className="archive-stage">
        <div className="archive-stage__layout">
          <div className="archive-stage__heatmap">
            <div className="archive-heatmap__months">
              {heatmap.monthMarkers.map((item) => (
                <span
                  className="archive-heatmap__month"
                  key={item.weekIndex}
                  style={{ gridColumn: `${item.weekIndex + 1} / span 4` }}
                >
                  {item.label}
                </span>
              ))}
            </div>

            <div className="archive-heatmap__body">
              <div className="archive-heatmap__weekdays">
                <span>一</span>
                <span>三</span>
                <span>五</span>
              </div>

              <div className="archive-heatmap__weeks">
                {heatmap.weeks.map((week, weekIndex) => (
                  <div className="archive-heatmap__week" key={weekIndex}>
                    {week.map((day) => (
                      <button
                        className={`archive-heatmap__cell ${
                          day.inYear ? `archive-heatmap__cell--level-${day.level}` : 'archive-heatmap__cell--out'
                        } ${day.date === selectedDate ? 'archive-heatmap__cell--selected' : ''}`}
                        disabled={!day.inYear}
                        key={day.date}
                        onClick={() => setSelectedDate(day.date)}
                        title={day.level ? `${day.label} 已签到` : `${day.label} 未签到`}
                        type="button"
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="archive-stage__legend">
            <span className="archive-stage__legend-title">签到轨迹</span>
            <span className="archive-stage__legend-subtitle">{currentYear}</span>
          </div>
        </div>
      </section>

      <section className="archive-panel archive-panel--day">
        <div className="archive-panel__header">
          <div>
            <Typography.Title level={4} style={{ margin: 0 }}>
              {dayjs(selectedDate).format('M月D日')} 学习记录
            </Typography.Title>
            <Typography.Text style={{ color: '#667085' }}>
              点击上方签到格子，可以查看当天看过和做过的题。
            </Typography.Text>
          </div>
          <Tag color={selectedViewRecords.length + selectedPracticeRecords.length > 0 ? 'green' : 'default'}>
            {selectedViewRecords.length + selectedPracticeRecords.length} 条记录
          </Tag>
        </div>

        <div className="archive-record-grid">
          <div>
            <Typography.Text strong>当天看过</Typography.Text>
            {studyRecordsQuery.isPending ? (
              <Typography.Text style={{ color: '#7c879d', display: 'block', marginTop: 12 }}>正在加载浏览记录...</Typography.Text>
            ) : selectedViewRecords.length ? (
              <div className="archive-list">
                {selectedViewRecords.map((item) => (
                  <div key={item.id} className="archive-list__item">
                    <div className="archive-list__content">
                      <Typography.Text strong>{item.questionTitle}</Typography.Text>
                      <Space wrap>
                        <Tag color="blue">{dayjs(item.createTime).format('HH:mm')}</Tag>
                        <Tag>难度 {item.questionDifficulty}</Tag>
                      </Space>
                    </div>
                    <Button type="link" onClick={() => navigate(`/questions/${item.questionId}`)}>
                      继续看
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <Empty description="当天没有浏览记录" />
            )}
          </div>

          <div>
            <Typography.Text strong>当天自测</Typography.Text>
            {studyRecordsQuery.isPending ? (
              <Typography.Text style={{ color: '#7c879d', display: 'block', marginTop: 12 }}>正在加载自测记录...</Typography.Text>
            ) : selectedPracticeRecords.length ? (
              <div className="archive-list">
                {selectedPracticeRecords.map((item) => (
                  <div key={item.id} className="archive-list__item">
                    <div className="archive-list__content">
                      <Typography.Text strong>{item.questionTitle}</Typography.Text>
                      <Space wrap>
                        <Tag color={item.isCorrect === 1 ? 'green' : 'error'}>
                          {item.isCorrect === 1 ? '回答正确' : '需要复盘'}
                        </Tag>
                        <Tag color="blue">{dayjs(item.createTime).format('HH:mm')}</Tag>
                      </Space>
                    </div>
                    <Button type="link" onClick={() => navigate(`/questions/${item.questionId}`)}>
                      去查看
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <Empty description="当天没有自测记录" />
            )}
          </div>
        </div>
      </section>

      <section className="archive-panel archive-panel--wide">
        <div className="archive-panel__header">
          <div>
            <Typography.Title level={4} style={{ margin: 0 }}>
              最近学习记录
            </Typography.Title>
            <Typography.Text style={{ color: '#667085' }}>
              最近浏览和自测会沉淀在这里，方便回到上次的位置。
            </Typography.Text>
          </div>
        </div>

        <div className="archive-record-grid">
          <div>
            <Typography.Text strong>最近看过</Typography.Text>
            {viewRecordQuery.isPending ? (
              <Typography.Text style={{ color: '#7c879d', display: 'block', marginTop: 12 }}>正在加载浏览记录...</Typography.Text>
            ) : viewRecordItems.length ? (
              <div className="archive-list">
                {viewRecordItems.map((item) => (
                  <div key={item.id} className="archive-list__item">
                    <div className="archive-list__content">
                      <Typography.Text strong>{item.questionTitle}</Typography.Text>
                      <Space wrap>
                        <Tag color="blue">{dayjs(item.createTime).format('M月D日 HH:mm')}</Tag>
                        <Tag>难度 {item.questionDifficulty}</Tag>
                      </Space>
                    </div>
                    <Button type="link" onClick={() => navigate(`/questions/${item.questionId}`)}>
                      继续看
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <Empty description="暂无浏览记录" />
            )}
          </div>

          <div>
            <Typography.Text strong>最近自测</Typography.Text>
            {practiceRecordQuery.isPending ? (
              <Typography.Text style={{ color: '#7c879d', display: 'block', marginTop: 12 }}>正在加载自测记录...</Typography.Text>
            ) : practiceRecordItems.length ? (
              <div className="archive-list">
                {practiceRecordItems.map((item) => (
                  <div key={item.id} className="archive-list__item">
                    <div className="archive-list__content">
                      <Typography.Text strong>{item.questionTitle}</Typography.Text>
                      <Space wrap>
                        <Tag color={item.isCorrect === 1 ? 'green' : 'error'}>
                          {item.isCorrect === 1 ? '回答正确' : '需要复盘'}
                        </Tag>
                        <Tag color="blue">{dayjs(item.createTime).format('M月D日 HH:mm')}</Tag>
                      </Space>
                    </div>
                    <Button type="link" onClick={() => navigate(`/questions/${item.questionId}`)}>
                      去查看
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <Empty description="暂无自测记录" />
            )}
          </div>
        </div>
      </section>

      <div className="archive-panels">
        <section className="archive-panel">
          <div className="archive-panel__header">
            <div>
              <Typography.Title level={4} style={{ margin: 0 }}>
                错题本
              </Typography.Title>
              <Typography.Text style={{ color: '#667085' }}>
                {wrongBookItems.length} 道待复盘
              </Typography.Text>
            </div>
            <Button type="link" onClick={() => navigate('/wrong-book')}>
              查看全部
            </Button>
          </div>

          {wrongBookQuery.isPending ? (
            <Typography.Text style={{ color: '#7c879d' }}>正在加载错题本...</Typography.Text>
          ) : wrongBookItems.length ? (
            <div className="archive-list">
              {wrongBookItems.slice(0, 4).map((item) => (
                <div key={item.recordId} className="archive-list__item">
                  <div className="archive-list__content">
                    <Typography.Text strong>{item.questionTitle}</Typography.Text>
                    <Typography.Text style={{ color: '#5c6784' }}>{item.selfTestContent}</Typography.Text>
                    <Space wrap>
                      <Tag color="error">错误 {item.wrongCount} 次</Tag>
                      {item.questionBankTitle ? <Tag color="geekblue">来自 {item.questionBankTitle}</Tag> : null}
                    </Space>
                  </div>
                  <Button type="link" onClick={() => navigate(`/questions/${item.questionId}`)}>
                    去重做
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <Empty description="当前没有错题" />
          )}
        </section>

        <section className="archive-panel">
          <div className="archive-panel__header">
            <div>
              <Typography.Title level={4} style={{ margin: 0 }}>
                收藏夹
              </Typography.Title>
              <Typography.Text style={{ color: '#667085' }}>
                {favoriteItems.length} 道已收藏
              </Typography.Text>
            </div>
            <Button type="link" onClick={() => navigate('/favorites')}>
              查看全部
            </Button>
          </div>

          {favoriteQuery.isPending ? (
            <Typography.Text style={{ color: '#7c879d' }}>正在加载收藏...</Typography.Text>
          ) : favoriteItems.length ? (
            <div className="archive-list">
              {favoriteItems.slice(0, 4).map((item) => (
                <div key={item.id} className="archive-list__item">
                  <div className="archive-list__content">
                    <Typography.Text strong>{item.questionTitle}</Typography.Text>
                    <Space wrap>
                      {item.questionBankTitle ? <Tag color="geekblue">来自 {item.questionBankTitle}</Tag> : null}
                      <Tag color="green">难度 {item.questionDifficulty}</Tag>
                    </Space>
                  </div>
                  <Button type="link" onClick={() => navigate(`/questions/${item.questionId}`)}>
                    去查看
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <Empty description="当前没有收藏题目" />
          )}
        </section>
      </div>
    </Space>
  )
}
