# AI Chat Frontend Log

## Step 1: 接入题目详情页 AI 对话

时间：2026-06-13

目标：在题目详情页提供一个可见、可操作的 AI 助教对话入口，用来联调后端 V2 会话和消息接口。

涉及文件：

- `src/shared/api/ai-chat.ts`
- `src/shared/types/domain.ts`
- `src/pages/question-detail/page.tsx`
- `src/index.css`

实现内容：

- 新增 AI 会话 API 封装。
- 新增 AI 会话和消息类型。
- 在题目详情页展示 AI 助教对话面板。
- 支持读取当前题目的历史会话。
- 支持发送追问，没有会话时自动创建会话。

验证：

```bash
npm run build
```

结果：通过。

## Step 2: 修复 AI 面板体验问题

时间：2026-06-13

问题 1：没有会话时一直 loading。

原因：`aiChatMessagesQuery` 在没有 `activeAiSessionId` 时是 disabled，但 React Query 的 `isPending` 仍可能为 true。原逻辑把它直接并入 `aiPanelLoading`，导致空会话状态一直显示加载中。

修复：

```ts
const aiPanelLoading = aiChatSessionsQuery.isPending || (Boolean(activeAiSessionId) && aiChatMessagesQuery.isPending)
```

问题 2：追问区域放在右侧栏太小。

修复：

- 将 AI 对话面板从右侧 `reader-aside` 移动到主内容区 `reader-main-surface`。
- 右侧栏只保留目录、收藏、自测等轻操作。
- 输入框改为更大的 composer 区域，支持 3 到 8 行高度。

问题 3：AI 返回内容直接显示 Markdown 原文。

修复：

- 新增 `renderAiMessageContent`。
- 用户消息仍按普通文本展示。
- 助教消息复用已有 `renderSectionBody` 渲染 Markdown 样式，支持标题、列表、代码块、引用和行内代码。
- 新增 `.ai-chat-markdown` 样式控制气泡内 Markdown 间距。

涉及文件：

- `src/pages/question-detail/page.tsx`
- `src/index.css`

验证：

```bash
npm run build
```

结果：通过。
