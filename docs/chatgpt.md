# ChatGPT 网页版安装与授权记录

[安装步骤](../README.md#chatgpt) · [下载技能包](https://github.com/WenqiOfficial/canva-cn-plugin/releases/latest)

## 当前支持范围

2026-12-24 在 ChatGPT 网页版个人账号测试。仅验证安装、技能发现和授权入口，没有发送生成请求或操作账号中的设计。

| 测试 | 网页端结果 |
| --- | --- |
| 同包声明 19 个技能和 HTTPS 远程 MCP | 识别出 19 个技能和 1 个服务器，插件列表标注「仅限桌面端」 |
| 更新为 v1.3.1 网页技能包，移除内置 MCP | 识别 19 个技能，出现「连接」按钮，点击后显示「已连接」 |
| 单独添加可画中国版 MCP，动态客户端注册（DCR） | 可画授权页返回 `Invalid redirect URI` |
| 单独添加同一服务，客户端标识符元数据文档（CIMD） | 可画授权页返回 `Internal Server Error` |

两次请求都在可画授权页中止。未获得网页端的工具列表，仓库的 30 个工具定义来自此前已授权的 Codex 环境。可先用对话里提供的文案或截图准备内容、核对信息。涉及实际设计文件的任务请在已授权客户端执行。

## 为什么桌面端能登录

Codex 的[插件配置](../plugins/canva-cn/.mcp.json)指定本机回调路径 `/canva-cn/callback`。Codex 使用 DCR，实际登录时会补上本地监听端口等信息。网页端由 ChatGPT 托管回调，其地址与本机不同。此次 DCR 报错表明网页回调未通过校验，具体原因仍需服务端核对。CIMD 的报错没有提供更具体的原因。

不要在网页端填写本机回调、复用其他客户端令牌或公开授权地址。导入内含 MCP 配置的其他客户端 ZIP 也可能触发桌面限制。

## 维护者复测

1. 从 [ChatGPT 插件](https://chatgpt.com/plugins) 的「＋」选择「添加自定义 MCP 服务器」。入口受账号和工作区策略影响。
2. 名称填 `canva-cn`，服务器地址填 `https://mcp.canva.cn/mcp`，身份验证选 OAuth。打开高级设置，等待自动发现，核对[可画公布的授权端点](https://mcp.canva.cn/.well-known/oauth-authorization-server)。记录实际选中的注册方法。
3. 阅读风险提示，确认服务和申请的权限范围后再继续。只有在可画页面完成授权、回到 ChatGPT 并成功发现工具后，才记录为连接成功。遇到错误时记录日期、阶段、注册方式和脱敏报错，不要提交含查询参数的链接。
4. 在获得账号持有人同意后，再单独验证读写操作。即使能列出工具，也不能据此判断编辑和导出可用。

每次构建会检查 ZIP 根目录、清单、图标、版本及全部技能文件，拒绝混入桌面 MCP 配置或私人应用绑定。CI 不使用个人账号，无法代替上述 OAuth 测试。

## 参考

- [OpenAI 对导入插件及桌面限制的说明](https://help.openai.com/en/articles/20001504-importing-and-syncing-plugin-marketplaces-from-github)
- [ChatGPT 自定义 MCP 连接](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt)
- [Codex OAuth 注册和回调机制](https://learn.chatgpt.com/docs/extend/mcp?surface=cli#oauth-client-registration)
