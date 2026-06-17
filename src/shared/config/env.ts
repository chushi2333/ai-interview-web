// 这里集中管理前端环境变量。
// 这样后面无论是本地、测试还是线上环境，都只需要改配置，不要在业务代码里到处写地址。
export const env = {
  // 本地开发时默认走 Vite 代理，所以这里留空字符串即可。
  // 如果后面部署到独立域名环境，再通过 VITE_API_BASE_URL 覆盖。
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? '',
}
