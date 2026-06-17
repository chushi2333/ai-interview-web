import { ConfigProvider } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import { RouterProvider } from 'react-router-dom'

import { AppProviders } from '@/app/providers'
import { router } from '@/app/router'

// 这里先统一放前端主题。
// 现在目标是做一个简洁、舒服、适合业务系统长期扩展的前台。
const theme = {
  token: {
    colorPrimary: '#1b5cff',
    borderRadius: 18,
    colorBgLayout: '#f4f6fb',
    colorBgContainer: '#ffffff',
    colorText: '#14213d',
    colorTextSecondary: '#5c6784',
    fontFamily:
      '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", "Hiragino Sans GB", sans-serif',
  },
}

export default function App() {
  return (
    <ConfigProvider locale={zhCN} theme={theme}>
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    </ConfigProvider>
  )
}
