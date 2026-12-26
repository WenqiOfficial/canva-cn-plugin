<p align="center">
  <img src="plugins/canva-cn/assets/logo.png" width="80" height="80" alt="Canva 可画">
</p>

<h1 align="center">可画中国版</h1>

<p align="center">
  用中文做海报、PPT、小红书和简历，也能用旧稿重新排版、画插图和批量填充模板。<br>
  <sub>Codex · Claude Code · Antigravity · Cursor · ChatGPT 网页技能 · Agent Skills<br>社区维护，访问设计需使用 canva.cn 账号授权</sub>
</p>

<p align="center">
  <a href="https://github.com/WenqiOfficial/canva-cn-plugin/releases/latest"><img alt="最新版本" src="https://img.shields.io/github/v/release/WenqiOfficial/canva-cn-plugin?style=flat&amp;label=release&amp;color=6956E8"></a>
  <a href="#技能一览"><img alt="19 个技能" src="https://img.shields.io/badge/Agent%20Skills-19-008F99?style=flat"></a>
  <a href="https://github.com/WenqiOfficial/canva-cn-plugin/actions/workflows/sync-release.yml"><img alt="上游同步状态" src="https://img.shields.io/github/actions/workflow/status/WenqiOfficial/canva-cn-plugin/sync-release.yml?branch=main&amp;label=sync&amp;style=flat"></a>
</p>

<p align="center">
  <a href="#安装"><strong>安装</strong></a>　·　<a href="#试一试">试一试</a>　·　<a href="#常见问题">常见问题</a>　·　<a href="https://github.com/WenqiOfficial/canva-cn-plugin/issues/new/choose">反馈</a>
</p>

## 安装

要直接操作可画设计，推荐使用已验证授权的 **Codex**。ChatGPT 网页版可安装 19 个技能，当前尚未通过可画账号授权。

| 客户端 | 推荐入口 |
| --- | --- |
| [Codex](#codex) | 在「添加插件市场」中粘贴 `WenqiOfficial/canva-cn-plugin` |
| [ChatGPT 网页版](#chatgpt) | 上传 `canva-cn-chatgpt-v*.zip`，仅含技能 |
| [Claude Code](#claude-code) | 运行 `/plugin install canva-cn --marketplace WenqiOfficial/canva-cn-plugin` |
| [Antigravity](#antigravity) | 用 `/plugin marketplace add` 添加仓库，再安装插件 |
| [Cursor](#cursor) | 下载 [Cursor 工作区 ZIP](https://github.com/WenqiOfficial/canva-cn-plugin/releases/latest)，解压后打开 |
| [其他客户端](docs/agent-skills.md) | 下载 [通用技能包](https://github.com/WenqiOfficial/canva-cn-plugin/releases/latest)，配置中国版 MCP |

**本机客户端也可以让 AI 帮你安装**。把这句话发给能操作本机的助手。

```text
请从 https://github.com/WenqiOfficial/canva-cn-plugin 安装适合当前客户端的可画中国版插件，保留已有配置，并引导我完成 canva.cn 授权。
```

### Codex

在插件页添加上述市场，搜索 **可画中国版** 并安装。也可以在终端执行以下命令。

```sh
codex plugin marketplace add WenqiOfficial/canva-cn-plugin
codex plugin add canva-cn@canva-cn-skills
```

已有用户保留原来的市场和插件标识，按[更新说明](#更新)刷新即可。离线安装可下载 `canva-cn-codex-plugin-v*.zip`，解压后进入包含 `.agents` 和 `plugins` 的目录，先执行 `codex plugin marketplace add .`，再执行上面的第二行。

<a id="chatgpt"></a>
### ChatGPT 网页版

1. 在[最新发布](https://github.com/WenqiOfficial/canva-cn-plugin/releases/latest)下载 **`canva-cn-chatgpt-v*.zip`**，保留压缩包。
2. 打开 [ChatGPT 插件](https://chatgpt.com/plugins)，点「＋」→「上传插件压缩包」，选择 ZIP，点「添加插件」。看不到上传入口时，检查账号或工作区权限。
3. 在「可画中国版」详情页点「连接」，确认显示 **19 个技能**。新开对话，选中该插件并提供文案或截图。例如：

```text
用可画中国版校对下面的海报文字，只根据我给的内容列出矛盾和重复，不访问账号。
旧书交换会｜周六 14:00 开始｜梧桐书店｜地点：梧桐书店｜周日 14:00 准时开场
```

> **「已连接」只表示技能插件已启用。** 实测网页端连接可画时，DCR 返回 `Invalid redirect URI`，CIMD 返回 `Internal Server Error`。当前无法通过这条路径读取、新建、修改或导出可画设计。需要操作账号时请使用 [Codex](#codex)。[实测记录和复测方法](docs/chatgpt.md)

导入的 ZIP 是独立副本，GitHub 发布新版后需手动更新。[ChatGPT 插件说明](https://help.openai.com/en/articles/20001256-plugins-in-chatgpt)

### Claude Code

```text
/plugin install canva-cn --marketplace WenqiOfficial/canva-cn-plugin
```

如果当前版本需要先添加市场，可使用下方 Antigravity 的两条命令。要在本地试用，解压 `canva-cn-claude-v*.zip` 后执行 `claude --plugin-dir ./canva-cn`。

### Antigravity

```text
/plugin marketplace add WenqiOfficial/canva-cn-plugin
/plugin install canva-cn@canva-cn-skills
```

也可以从 [Release](https://github.com/WenqiOfficial/canva-cn-plugin/releases/latest) 获取包含 `plugin.json` 和 MCP 配置的 `canva-cn-antigravity-v*.zip`。

### Cursor

下载 `canva-cn-cursor-v*.zip`，保留隐藏目录，打开解压后的工作区。在 Cursor 设置中连接 `canva-cn`。[已有项目的合并方法](.cursor/README.md)适用于需要保留其他服务的情况。仓库也提供 Cursor 市场清单，目前使用本地工作区即可。

## 试一试

以下示例需要已授权的可画中国版 MCP。新开一个对话，复制下面这句话。第一张海报不需要准备模板或素材。

```text
用可画中国版做一张「旧书交换会」海报。
周六下午两点，梧桐书店。
用暖黄色背景和手绘书本，主标题写
“带一本书，换一个故事”。先给我看候选稿。
```

| 想做什么 | 可以这样说 |
| --- | --- |
| 把大纲变成 PPT | 用可画把这份大纲做成 6 页演示文稿，每页只讲一个观点，保留所有数字。 |
| 适配小红书 | 把这张海报做成 1080 × 1440 的小红书竖图，检查标题有没有被裁掉，保留原稿。 |
| 审稿和修改 | 先列出这份设计里最难读的三处，再改第二页。给我看预览，等我确认再保存。 |
| 批量做邀请函 | 用这份表格填充邀请函模板。先用第一行做样例，我确认后再处理其余行。 |

### 不打开浏览器，用旧稿做新海报

已有可编辑设计时，可以让可画直接复制母版、重排文字和图形。把下面的稿名换成你自己的。

```text
用「旧书交换会」做母版，保留原稿，全程不打开浏览器。
复制后改成「蓝桉萤火夜读会」海报，尺寸 1080 × 1440。
用可编辑的矢量图形画蓝桉叶和萤火虫，清除旧活动信息。
先校对并给我看预览，等我确认保存后导出 PNG 和 PDF。
```

## 技能一览

直接说出你想做的事即可。点击技能名称可以查看具体步骤。

| 任务 | 包含的技能 |
| --- | --- |
| 中国版增强 | [母版重排](plugins/canva-cn/skills/canva-cn-native-design/SKILL.md) · [矢量插画](plugins/canva-cn/skills/canva-cn-vector-illustration/SKILL.md) · [母版管理](plugins/canva-cn/skills/canva-cn-template-manager/SKILL.md) · [内容校对](plugins/canva-cn/skills/canva-cn-content-check/SKILL.md) |
| 创建与导出 | [通用设计与文件管理](plugins/canva-cn/skills/canva-agent-guide/SKILL.md) · [宣传单](plugins/canva-cn/skills/canva-create-flyer/SKILL.md) · [商品广告](plugins/canva-cn/skills/canva-product-ad/SKILL.md) |
| 社交媒体 | [系列活动](plugins/canva-cn/skills/canva-social-media-campaign/SKILL.md) · [Instagram 图文](plugins/canva-cn/skills/canva-instagram-post/SKILL.md) · [视频封面](plugins/canva-cn/skills/canva-thumbnail-maker/SKILL.md) · [多尺寸适配](plugins/canva-cn/skills/canva-resize-for-social-media/SKILL.md) |
| 审阅与改稿 | [设计点评](plugins/canva-cn/skills/canva-design-feedback/SKILL.md) · [编辑设计](plugins/canva-cn/skills/canva-edit-design/SKILL.md) · [按评论修改](plugins/canva-cn/skills/canva-implement-feedback/SKILL.md) |
| 品牌规范 | [检查品牌一致性](plugins/canva-cn/skills/canva-brand-check/SKILL.md) · [应用品牌样式](plugins/canva-cn/skills/canva-apply-brand/SKILL.md) |
| 模板与数据 | [设置填充字段](plugins/canva-cn/skills/canva-template-autofill-setup/SKILL.md) · [填充模板](plugins/canva-cn/skills/canva-autofill/SKILL.md) · [批量创建](plugins/canva-cn/skills/canva-bulk-create/SKILL.md) |

## 更新

Codex 用户在终端刷新市场并重新安装。仓库改名后，旧 Git 地址仍可跳转，市场标识保持 `canva-cn-skills`。

```sh
codex plugin marketplace upgrade canva-cn-skills
codex plugin add canva-cn@canva-cn-skills
```

Claude Code 和 Antigravity 用户可以用 `/plugin marketplace update canva-cn-skills` 刷新市场，再通过客户端更新插件。ZIP 用户请下载[最新版本](https://github.com/WenqiOfficial/canva-cn-plugin/releases/latest)，替换对应插件文件，保留自己添加的配置。

## 常见问题

<details>
<summary>没有看到“添加插件市场”，或安装后找不到插件</summary>

可以改用[命令行或 ZIP 安装](#安装)。已添加市场后，还需要在市场中安装并启用 **可画中国版**。完成授权后新开一个对话。如果曾经手动配置过同名的 `canva-cn` 服务，请确认当前使用的是本插件。

</details>

<details>
<summary>Codex 登录时出现 Internal Server Error</summary>

关闭旧的报错页面，在本机终端执行下面的命令，再到新打开的可画中国版页面完成授权。

```sh
codex mcp login canva-cn --oauth-client-registration dcr
```

从 v1.0.2 起，插件使用专属的本机回调路径，让兼容的 Codex 版本自动选择 DCR。已经能正常使用时，无需重复登录。

</details>

<details>
<summary>为什么生成后还需要我提供编辑链接？</summary>

AI 生成时，可画可能只返回候选链接和缩略图。插件会先检查有没有可读取的设计 ID。仍然没有时，若想继续编辑那张候选稿，需要在可画里打开它并提供编辑链接。

已有可编辑母版时，可以直接用纯 MCP 完成复制、排版、预览、保存和导出，无需打开网页。首次账号授权仍需登录。

</details>

<details>
<summary>能直接使用本地照片吗？会覆盖我的原稿吗？</summary>

请先把本地或私有素材上传到可画，再提供含该素材的设计链接。插件只能直接导入已公开的 HTTPS 素材。做商品广告时请提供真实商品图和可编辑模板。

编辑有预览，确认后才保存。改尺寸会创建副本，批量填充默认生成新设计。合并或删页需要单独确认。评论和回复对协作者可见。

</details>

<details>
<summary>能生成视频、抠图或直接发布吗？</summary>

暂不支持生成视频、自动抠图、写入品牌套件或一键发布到社交平台。可以用已有图片制作视频封面。插件只连接 `https://mcp.canva.cn/mcp`，具体可用功能和额度取决于可画账户。

</details>

## 官方更新怎么同步

<!-- sync-status:start -->

| 官方版本 | 中国版 | 已跟进 / 已收录 | 沿用稳定版 | 中国版增强 | 待适配 |
| --- | --- | --- | --- | --- | --- |
| [17.0.8](https://github.com/canva-sdks/canva-skills/tree/ffc3ebd735436f53bd6c5bf2e4cb2dc188b613cf) | v2.0.0 | 15/15 | 0 | 4 | 0 |

<!-- sync-status:end -->

每天北京时间 **08:17** 计划检查 [Canva Skills 最新正式版](https://github.com/canva-sdks/canva-skills/releases/latest)。表中「已收录」只统计已适配的官方技能，「待适配」包括沿用旧版的技能和新增候选。点击官方版本可查看对应提交。

- **兼容更新自动发布。** 官方设计指南保留可复用的英文原文，操作步骤和差异说明使用中文。每个新正式版通过检查后自动打包。重复检查同一发布不会重复发版。
- **单个技能需要复核时，其他技能照常升级。** 该技能沿用上次验证过的版本，后续检查通过就自动跟进。新增技能先进入候选清单，不会直接安装。
- **许可、服务注册或版本回退等影响整个插件的变化会暂停发布。** 机器人把差异集中到一份审查草稿。同步不需要可画账号或 AI 额度。

[查看同步记录](https://github.com/WenqiOfficial/canva-cn-plugin/actions/workflows/sync-release.yml) · [本版来源与变更](upstream.lock.json) · [审查与恢复流程](CONTRIBUTING.md#处理兼容性审查)

## 反馈与贡献

[报告问题](https://github.com/WenqiOfficial/canva-cn-plugin/issues/new?template=bug.yml) · [建议新功能](https://github.com/WenqiOfficial/canva-cn-plugin/issues/new?template=idea.yml) · [隐私说明](PRIVACY.md) · [参与维护](https://github.com/WenqiOfficial/canva-cn-plugin/blob/main/CONTRIBUTING.md)

本项目基于 [Canva Skills](https://github.com/canva-sdks/canva-skills) 适配，独立维护中国版增强功能。采用 [Apache 2.0](LICENSE) 许可，详见 [NOTICE](NOTICE)。Canva 和可画商标归各自权利人所有。
