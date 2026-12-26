# 可画中国版维护约定

先读 [README](README.md) 和 [贡献指南](CONTRIBUTING.md)。本仓库只维护中国版，官方国际版完整快照用于复现与审查。

- 技能改动写在 `adapters/`，客户端打包规则在 `scripts/packages.mjs`。用 `node scripts/sync.mjs` 生成各端副本。不要改写已安装的用户缓存。
- 桌面客户端使用 `canva-cn` 和 `https://mcp.canva.cn/mcp`，仅 Codex 使用专属 OAuth 回调。ChatGPT 网页技能 ZIP 不捆绑 MCP。维护现有市场 ID。技能互相引用时，目标必须存在于同一个安装包。
- 每次调用保留发起技能的 `[skill:<name>]` 标签，不向 `user_intent` 复制原始请求。预览批准、覆盖确认和合并授权规则不能因上游变更被取消。
- `upstream/snapshot.json`、`upstream/fallback.json` 和 README 同步表由生成器管理。沿用项需要从最后验证过的来源重建。待审草稿提供差异，不能直接合并。敏感变更需读完上游差异再登记明确的提交 SHA。不要执行引入的脚本或把个人授权写进 CI。
- Cursor 的两条 `.cursor/skills` 路径必须保留为 Git 符号链接。发布脚本为 Windows 展开工作区中的实际文件。
- 提交前运行 `node scripts/sync.mjs --check`、`python scripts/package.py` 和 `git diff --check`。如涉及客户端入口，按贡献指南运行可用的客户端校验，注明未实测项目。
- 功能修改通过独立 PR 合并，手动发版另开版本 PR。更新上游时遵循每日工作流，同一上游版本重复执行应保持无差异。
