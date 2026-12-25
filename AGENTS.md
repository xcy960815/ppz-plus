# ppz-plus AI 协作入口

更新时间：2026-12-25

本文件是 `ppz-plus` 的 AI 协作入口和规则索引。长期执行规则、架构边界与专项进度维护在 `.agents/`；`docs/` 是对外的 VitePress 文档站，不是临时草稿区。

## 必须遵守（项目红线）

- `ppz-plus` 是基于标准 VS Code 插件框架长期演进的新项目，继承旧 PPZ 的产品能力，不继承旧实现。
- 旧 PPZ 仓库只作为需求来源和视觉/交互参考；页面类 UI 不允许直接复用旧 PPZ 的 Vue 组件、Webview 脚本、样式或运行时代码。
- 本机旧 PPZ 仓库路径为 `/Users/opera/Documents/my-repositories/vscode`；迁移旧界面或旧能力时优先读取该仓库源码。
- **强制使用 `pnpm`**：安装依赖、执行脚本、编译或测试时都必须使用 `pnpm`，禁止使用 `npm` / `yarn`（`preinstall` 已由 `scripts/ensure-pnpm.cjs` 拦截）。
- **默认不主动跑 `pnpm compile` 构建**：修改功能或修复 bug 后，默认不要主动跑构建（如 `pnpm compile`、`pnpm package:vsix`、`pnpm docs:build`）；是否构建、打包、完整验证由用户后续明确要求。
- **不写旧 PPZ 兼容分支**：修 bug 只修 `ppz-plus` 当前新架构中的真实问题，不为了旧 PPZ 的历史实现、旧返回结构或旧兼容路径增加兼容分支；字段名或返回结构不一致时，通过当前模型、SQL alias、类型定义或数据契约修正，严禁 `a ?? b ?? legacyC` 这类多形态兼容兜底。
- **中文 JSDoc**：新增或修改代码时，变量和方法默认补充标准 JSDoc 注释，描述文本使用中文（聚焦意图、边界与副作用，避免复述代码字面含义）。
- **分层边界**：`Presentation` 只负责 VS Code UI 入口，不直接做数据库逻辑；`Application` 不直接依赖具体数据库驱动；`Domain` 不依赖 `vscode`、数据库驱动或 Node 运行时细节。
- **密码与同步安全**：数据库连接密码等敏感字段仅存本机 VS Code `SecretStorage`，严禁进入远端同步载荷或普通配置存储。
- **进度与发布**：功能迁移和能力支持进度统一维护在 `.agents/todolist.md`（完成项追加 `✅`）；提交信息保持 Conventional Commits 规范以配合 `standard-version` 自动生成 changelog。

## 技术栈与项目事实

- **核心技术栈**：VS Code 插件（`engines.vscode: ^1.125.0`）、TypeScript（`strict: true`，`Node16` / `ES2022`）、`mysql2`、`pg`、`mssql`、`@vscode/sqlite3`。
- **测试与工具链**：Mocha + `@vscode/test-electron`（`src/test/`）、ESLint 10（`typescript-eslint`）、Prettier、Husky + `lint-staged`、`standard-version`。
- **文档站**：`docs/` 为 VitePress 文档站（含中英文页面 `docs/guide/`、`docs/en/`）。
- **关联仓库**：旧 PPZ 仓库本机路径 `/Users/opera/Documents/my-repositories/vscode`（仅作需求与视觉参考，不复用代码）。

## 先读什么

开始实现或排障前，按任务风险和影响范围按需建立上下文：

1. 先读本文件确认硬约束，再按需阅读下方 `.agents/core/` 与 `.agents/standards/` 文档。
2. 涉及分层、目录职责或子系统依赖时读 `.agents/core/project-overview.md`。
3. 运行项目命令前核对 `package.json` 的实际 scripts 与 `.agents/core/verification.md`。
4. 涉及旧 PPZ 能力或界面迁移时读 `.agents/legacy-ppz-analysis.md` 和 `.agents/ui-migration.md`。
5. 涉及 MSSQL、CockroachDB、MariaDB 支持时读 `.agents/database-engine-expansion-plan.md`。
6. 涉及任务进度或新增能力时读并维护 `.agents/todolist.md`。
7. 涉及发布或 changelog 时读 `.agents/changelog-automation.md`。

## 规则索引

### 核心规则（`.agents/core/`）

- [project-overview.md](.agents/core/project-overview.md)：项目定位、分层边界、真实目录结构、子系统职责与连接双轨存储策略。
- [decision-gates.md](.agents/core/decision-gates.md)：可直接做 vs 必须先确认、规则沉淀模板、精简优先与极简代码洁癖规则。
- [documentation-policy.md](.agents/core/documentation-policy.md)：`.agents/` 长期规则与 `docs/` VitePress 对外文档站的归属边界。
- [verification.md](.agents/core/verification.md)：包管理、默认不主动构建策略、ESLint/测试规范与交付校验清单。

### 协作规范（`.agents/standards/`）

- [git-contribution-hygiene.md](.agents/standards/git-contribution-hygiene.md)：固定提交身份、禁止 AI 协作者尾注、Merge commit 合并、`main` 默认分支、Husky 钩子与推送回退通道。

### 专项记忆与计划（原路径保留）

- [project-memory.md](.agents/project-memory.md)：项目定位、长期共识、阶段性决策、数据库推进顺序和高风险提醒。
- [ui-migration.md](.agents/ui-migration.md)：旧 PPZ 页面类 UI 复刻规则和视觉迁移约束。
- [legacy-ppz-analysis.md](.agents/legacy-ppz-analysis.md)：旧 PPZ 能力审计与 `ppz-plus` 重写基线。
- [database-engine-expansion-plan.md](.agents/database-engine-expansion-plan.md)：MSSQL、CockroachDB、MariaDB 接入技术方案。
- [todolist.md](.agents/todolist.md)：迁移清单、支持清单和完成状态。
- [changelog-automation.md](.agents/changelog-automation.md)：`standard-version` changelog 与 release 自动化规则。

## 默认工作方式

1. 定位需求所属功能域与数据库引擎，以及最终用户可见行为。
2. 查找真实入口文件（`src/presentation/` 命令、Tree View、Webview、`src/application/useCases/`、`src/infrastructure/`），不只按文件名猜。
3. 核对上下游调用链、capability 声明、连接存储与驱动边界。
4. 新增 helper、use case、适配器或类型前，先用 `rg` 查重，确认是否已有相同或可扩展实现。
5. 对照 `.agents/core/decision-gates.md` 判断是否需要先提示用户确认。
6. 保持 `Presentation → Application → Domain ← Infrastructure` 分层，不跨层混写。
7. 做最小必要修改，不顺手重构无关模块，也不写旧 PPZ 兼容分支。
8. 完成后按 `.agents/core/verification.md` 做最小充分验证（默认不主动跑 `pnpm compile` 构建），并说明未验证风险。
9. 未获用户明确授权，不执行 `git commit`、`git push`、`git merge` 或改写历史；授权后遵守 `.agents/standards/git-contribution-hygiene.md`。

## 代码取舍

- **防过度防御**：几乎不会发生的边界或并发问题，先讲清概率并经用户确认后再加，严禁为“理论上更稳”私自膨胀代码。
- **入口单次校验**：外部数据（Webview 消息、VS Code 命令入参、导入文件 SQL/CSV/JSON、同步载荷、连接 URL）只在边界校验一次，内部靠类型系统流转，禁止层层重复判断。
- **拒绝提前抽象**：单次使用的逻辑就近内联（至少 2 个长期真实调用方或隔离明确复杂性才抽公共模块），禁止无边界价值的换名/透传包装。
- **控制复杂度**：非必要不用 `try/catch`（禁止 `throw` + 紧邻 `catch` 当局部控制流），能单函数清晰搞定的别硬拆；语义不同路径保持分开，不硬合带开关的函数。
- **严格类型与减法优先**：TS/JS 禁写 `any`（`eslint.config.mjs` 已开启 `@typescript-eslint/no-explicit-any: error` 与 `use-unknown-in-catch-callback-variable: error`）；错误边界与外部载荷先收窄类型再消费。改完默认追求相关代码变少，变多时必须是新的真实业务行为。

## 不要碰的内容

默认不要编辑以下生成物、缓存或产物目录：

- `node_modules/`
- `out/`
- `dist/`
- `.pnpm-store/`
- `.vscode-test/`
- `.vsix-stage/`
- `*.vsix`
- `docs/.vitepress/cache/`
- `docs/.vitepress/dist/`

凭据保护红线：禁止把数据库密码、同步令牌或其他敏感信息写入仓库文件、普通 VS Code 配置或远端同步载荷；密码仅允许保存在本机 `SecretStorage`。

## 交付要求

每次交付至少说明：

- **改了什么**：涉及的文件、层与行为变化。
- **为什么这么改**：对应需求、根因或规则依据。
- **做了哪些验证**：实际执行的检查命令与结果（未跑构建时如实说明）。
- **没有验证什么或还依赖哪些外部环境**：例如未执行的 `pnpm compile` / `pnpm test`、缺少的 MySQL/PostgreSQL/MSSQL 实例等。

新规则建议按 `.agents/core/decision-gates.md` 的「规则沉淀」模板提出。
