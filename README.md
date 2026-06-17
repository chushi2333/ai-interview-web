# AI Interview Web

AI Interview 的前端项目，用于配合后端完成面试刷题、题库浏览、题目搜索、学习记录和 AI 助教对话体验。

项目基于 React + TypeScript + Vite 构建，重点不是营销页展示，而是面向真实学习场景的功能型前端。

## 功能模块

- 登录与用户状态管理
- 首页与学习工作台
- 题库列表与题库详情
- 题目详情与题目图片展示
- 题目搜索
- 用户资料页
- 学习记录与统计展示
- AI 助教对话入口

## 技术栈

| 分类 | 技术 |
| --- | --- |
| 前端框架 | React 19, TypeScript |
| 构建工具 | Vite |
| 路由 | React Router |
| UI 组件 | Ant Design |
| 状态管理 | Zustand |
| 请求 | Axios |
| 服务端状态 | TanStack Query |
| 图表 | ECharts |
| 样式 | Tailwind CSS |

## 本地启动

安装依赖：

```bash
npm install
```

启动开发服务：

```bash
npm run dev
```

构建生产包：

```bash
npm run build
```

本地预览构建结果：

```bash
npm run preview
```

## 项目结构

```text
src
├── app              # 路由和全局 Provider
├── pages            # 页面模块
├── shared
│   ├── api          # 后端接口封装
│   ├── config       # 前端环境配置
│   ├── lib          # 请求、鉴权、跳转等通用逻辑
│   ├── store        # 全局状态
│   └── types        # 类型定义
└── assets           # 静态资源
```

## 配置说明

后端接口地址通过环境变量配置。

示例：

```bash
VITE_API_BASE_URL=http://localhost:8080
```

本地敏感配置不要提交到仓库，可以放在 `.env.local` 中。

## 关联项目

后端项目：

- [Ai-interview](https://github.com/chushi2333/Ai-interview)

## 当前状态

当前前端主要用于配合后端接口联调和展示 AI 面试平台的核心业务流程。后续可以继续完善页面交互、错误状态、加载状态、移动端适配和 AI 对话体验。
