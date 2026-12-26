# 参与维护

[返回首页](README.md) · [提交问题](https://github.com/WenqiOfficial/canva-cn-plugin/issues/new/choose) · [同步记录](https://github.com/WenqiOfficial/canva-cn-plugin/actions/workflows/sync-release.yml)

## 反馈与改进

遇到错误时，请说明使用的客户端、出错步骤和报错原文。公开提交前，请移除账号信息、私有设计链接、完整授权链接和令牌。建议新功能时，给出一句你希望对 Codex 说的话，以及希望得到的结果。

提交改动前先从 `main` 新建分支。一个拉取请求只解决一件事，说明改动前后的行为和已做的验证。纯文档改动不需要升级插件版本。

[架构评估与第 13 次运行复盘](docs/architecture.md)

## 源码与生成结果

| 修改目标 | 源文件 |
| --- | --- |
| 中文步骤、触发条件、四项增强功能 | [skills.mjs](adapters/skills.mjs) · [extensions.mjs](adapters/extensions.mjs) |
| 共用 MCP 操作、预览和保存规则 | [workflows.mjs](adapters/workflows.mjs) |
| 上游段落与中国版替换文本 | [overrides.json](adapters/overrides.json) |
| 中国版参数快照和索引 | [cn-schemas.json](adapters/cn-schemas.json) · [cn-tools.json](adapters/cn-tools.json) |
| 源码读取、变更判断、锁文件 | [upstream.mjs](scripts/upstream.mjs) · [sync.mjs](scripts/sync.mjs) |
| 术语转换、风险检查、按技能选择版本 | [compatibility.mjs](adapters/compatibility.mjs) · [selection.mjs](scripts/selection.mjs) |
| 同步状态、机器人草稿 | [status.mjs](scripts/status.mjs) · [review.mjs](scripts/review.mjs) |
| 技能编译与各客户端清单 | [skills.mjs](scripts/skills.mjs) · [packages.mjs](scripts/packages.mjs) |
| 发布包与每日同步 | [package.py](scripts/package.py) · [sync-release.yml](.github/workflows/sync-release.yml) |

`plugins/` 下五个客户端的技能与参考资料由同一份输入生成，避免手工修改副本。四个市场入口和对应 MCP 配置由生成器管理。Cursor 的两个工作区入口由 Git 符号链接指向同一技能目录。ChatGPT 网页版使用独立 ZIP，保留根目录清单，禁止捆绑 MCP 和个人应用 ID。[网页版验证步骤](docs/chatgpt.md)

## 本地维护

需要 Git、Node.js 24 或更高版本以及 Python 3.11 或更高版本。构建只依赖标准库。普通改动使用已锁定的官方快照，不需要联网或个人可画授权。

```sh
node scripts/sync.mjs
node scripts/sync.mjs --check
node --test test/*.test.mjs
python -B -m unittest discover -s test -v
python scripts/package.py
git diff --check
```

对照本机可用的客户端运行 `claude plugin validate ./plugins/canva-cn-claude`、`claude plugin validate .` 和 `agy plugin validate ./plugins/canva-cn-antigravity`。Codex 用独立 CODEX_HOME 添加本地市场。Cursor 在解压的工作区检查 MCP 和技能发现。结构校验与登录后的设计操作分开报告。

## 官方发布与中国版适配

每日计划于北京时间 08:17 读取 [Canva Skills 最新正式发布](https://github.com/canva-sdks/canva-skills/releases/latest)，也可手动运行。GitHub 可能延迟排程。上游会重建同一个标签，一天内多次更新以运行时可见的正式版为准。

1. 读取 Release ID 和标签提交，核对完整 Git 树，按路径、模式和 blob 保存全部客户端、草稿及参考资料。上游脚本和软链接只作为数据归档。以官方上传包的版本号核对移动标签和带版本号的标签。同版本可重建，补发旧版本或标签与清单不符时进入审查，避免仅凭发布时间自动降级。
2. 选用官方 Cursor 包中的完整同名技能作为统一内容来源。独立 CLI 需要另外的授权机制，只存档。Codex 的试验性增减和市场文案变化不会改变中国版技能选择。
3. 按技能生成中国版指南、操作步骤和参数表。仅转换已知的 MCP 地址、工具前缀和明确对应的顶层字段写法。段落替换允许重新换行和等价列表符，前提是能唯一匹配。签名链接、嵌套参数和新工具不能靠名称猜测。涉及授权、用户确认或数据外发的段落变化需要复核。规则不能识别所有自然语言语义，审查时仍需阅读差异。
4. 分别选择每个技能的可用版本，再核对转交目标和包内引用。若某个技能沿用旧版，新增或修改了对它的转交步骤的技能也要沿用旧版，直到所有依赖一致。其余技能正常升级。每次都与上一次验证通过的源码比较，连续两次出现相同的待审指令也不会自动放行。
5. 新的 Release ID 或提交通过检查后，自动递增补丁号，更新 README 的同步表和版本清单。仅源码变化时仍归档官方发布，变更列表只计入安装内容有变化的技能。工作流校验各端和压缩包后才推送 main、创建 Release。相同发布可重跑，已发布的附件不会被覆盖。
6. 手动发版使用独立 PR。只修改锁文件顶层 `version`，运行 `node scripts/sync.mjs` 并添加 `.github/releases/v版本号.md`。合并时发布本次审查的锁定版本，后续上游变化留到下次同步。

### 复现与校验

本地打包统一 Markdown、JSON 和许可文本的换行，保留图片和官方源码的原始字节。回归测试用 LF 和 CRLF 分别打包，比较全部附件。每次发布和无更新的定时检查都会下载线上 `SHA256SUMS`，核对版本、上游提交、附件列表及 GitHub 记录的文件摘要。新发布还会比对本地清单。缺失、未完成或摘要不一致会导致检查失败，工作流不会自行删除或覆盖已有发布。

## 处理兼容性审查

| 遇到的变化 | 自动处理 | 维护者如何复核 |
| --- | --- | --- |
| 工具、参数、审批或引用不兼容 | 在 `pending` 记为 `held`，保留该技能上次通过检查的源码。其余兼容项正常发版。 | 从 `sourceRevision` 对照这次提交，确认原因、工具定义和交接步骤。 |
| 新的官方技能 | 在 `pending` 记为 `new`，列出来源、已知工具、对应参数和未识别项。不会加入安装包。 | 复核中国版能力，补充适配规则、使用说明和验证后再纳入。 |
| 注册方式、许可、版本倒退、无法复现稳定技能 | 仅在草稿中保留候选快照，主分支继续使用原版。 | 检查 `upstream/pending.json` 和候选快照，排除上游误发，必要时修复生成器。 |
| 获取失败、快照校验错误、打包或发布失败 | Actions 报错，保留日志。 | 修复失败步骤再重跑。不要绕过校验或覆盖已发布的附件。 |

完整上游源码在 `upstream/snapshot.json`，沿用技能的原始文件单独保存在 `upstream/fallback.json`。两者都由锁文件校验。删除待审项、手改摘要或直接复制旧安装包均不能完成适配。运行 `node scripts/status.mjs` 可查看与 README、Release 和 Actions 相同的同步表。

机器人复用 [review/canva-skills 草稿](https://github.com/WenqiOfficial/canva-cn-plugin/pulls?q=is%3Apr+head%3Areview%2Fcanva-skills)。局部待审先发版，再刷新草稿。上游恢复兼容后会移除沿用记录，并在没有待审项时关闭无人参与的机器人草稿。人工修改过的标题、正文或分支会保留。机器人不合并草稿。请从 main 另开修复分支。

先核对 `upstream.lock.json` 和草稿里的 `upstream/pending.json`。修改中文步骤或替换规则后，已归档的更新可以直接离线运行 `node scripts/sync.mjs`。

人工核对单个技能后，在[已审查提交](adapters/reviewed-revisions.json)中追加 `{"revision":"完整的 40 位提交 SHA","skills":["canva-edit-design"]}`，替换为实际提交和技能名。它仅对该次提交的指定技能有效。直接添加 SHA 字符串会放行该提交中其他待审内容，只适用于已完整审查的整版更新。两种记录都不能跳过正文适配、工具校验、版本防回退或打包检查。

全局待审或需要重新获取官方输入时使用下列命令。

```sh
mkdir -p .cache
curl -fsSL https://api.github.com/repos/canva-sdks/canva-skills/releases/latest -o .cache/release.json
node scripts/sync.mjs .cache/release.json --keep-version
node scripts/sync.mjs --check
```

确认输入仍为目标提交。上游另有正式版时应重新核对。功能 PR 保持版本号，合并后用独立版本 PR 发布。已有匹配发布标签的本地上游仓库时，可将路径作为第二个参数传入。不要将带个人资料或授权信息的响应写入快照。

## 核对中国版能力

当前快照来自 2026-12-11 经 OAuth 发现的 30 个工具。工具出现在列表中，并不保证每个账户都能调用。更新快照时，在本机已授权环境中复核参数、权限与实际响应，只保留必要的工具定义。仓库和 Actions 都不需要可画凭据。

修改登录流程时，同时确认新安装的授权跳转和已有授权的升级。中国版从 v1.0.2 起使用插件专属的本机回调路径，背景见 [Codex 的 MCP 授权说明](https://learn.chatgpt.com/docs/extend/mcp?surface=cli#oauth-client-registration)。
