# 文档归属规则

更新时间：2026-12-25

本项目把文档严格划分为两类职责，禁止混放：

- `.agents/`：长期有效、面向 AI 与开发者的协作规则、架构边界、迁移基线、技术方案与进度清单。
- `docs/`：**VitePress 对外用户文档站**（对应 `pnpm docs:dev`、`pnpm docs:build`、`pnpm docs:preview`），包含中文与英文使用指南、安装说明、架构介绍与支持页，**不是**临时草稿或归档目录。

## `.agents/` 目录职责

- `core/`：长期有效的项目总览与架构约束（`project-overview.md`）、决策门槛与代码洁癖规则（`decision-gates.md`）、文档归属规则（本文件）、验证规则（`verification.md`）。
- `standards/`：Git 贡献、提交身份、合并与推送规范（`git-contribution-hygiene.md`）。
- 根目录专项文件（原路径长期保留，不随意删除或搬迁）：
  - `project-memory.md`：项目定位、长期共识、阶段性决策与高风险提醒。
  - `todolist.md`：功能迁移与支持进度清单（完成项追加 `✅`）。
  - `ui-migration.md`：旧 PPZ 页面类 UI 复刻约束。
  - `legacy-ppz-analysis.md`：旧 PPZ 能力审计与重写基线。
  - `database-engine-expansion-plan.md`：MSSQL / CockroachDB / MariaDB 接入技术方案。
  - `changelog-automation.md`：`standard-version` changelog 与发版自动化说明。

## `docs/` 目录职责（VitePress 文档站）

- `docs/.vitepress/`：VitePress 配置与主题（`cache/` 与 `dist/` 为构建缓存/产物，不要手工编辑）。
- `docs/index.md`、`docs/support.md`、`docs/guide/`：中文对外站点内容。
- `docs/en/`：英文对外站点内容。
- `docs/public/`：站点静态资源。

## 写作与维护原则

1. 长期执行规则、内部架构约束和开发流程变更写入 `.agents/`。
2. 面向插件终端用户的安装、使用、支持说明才更新到 `docs/`（同步关注中英文页面一致性）。
3. 不要把临时排障草稿、一次性任务记录或 AI 过程笔记塞入 `docs/`，以免被 VitePress 站点对外发布。
4. 新规则建议、授权和沉淀统一走 `.agents/core/decision-gates.md` 中的「规则沉淀」模板。
