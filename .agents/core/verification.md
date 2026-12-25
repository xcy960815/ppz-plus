# 验证规则

更新时间：2026-12-25

本文件吸收并归位原 `.agents/workflow.md` 中的包管理、构建与验证策略。验证按改动风险选择最小充分路径，全部命令均来自仓库真实的 `package.json`。

## 包管理约束

- 强制使用 `pnpm`（`packageManager: pnpm@11.7.0`）；禁止使用 `npm` / `yarn`。
- `preinstall` 钩子运行 `node ./scripts/ensure-pnpm.cjs` 拦截非 `pnpm` 安装。

## 默认不主动执行构建（项目既有约束）

- 修改功能或修复 bug 后，**默认不要主动跑构建命令**（包括 `pnpm compile`、`pnpm watch`、`pnpm package:vsix`、`pnpm docs:build`）。
- 只有用户明确要求构建、打包或完整测试时，才执行对应命令。
- 注意：`package.json` 的 `pretest` 会自动执行 `pnpm compile && pnpm lint`，因此运行 `pnpm test` 也会触发编译。默认未经要求不要主动运行 `pnpm test`。

## 可用检查脚本（均来自 `package.json`）

按需在用户要求或风险确实需要时选用：

| 命令                | 作用                                                  | 说明                                          |
| ------------------- | ----------------------------------------------------- | --------------------------------------------- |
| `pnpm lint`         | `eslint src`                                          | 检查 TS 规则、禁 `any`、测试注册禁循环等      |
| `pnpm format:check` | `prettier --check .`                                  | 检查全量格式（日常小改优先只查变动文件）      |
| `pnpm compile`      | `tsc -p ./`                                           | 编译输出到 `out/`（**默认不主动跑**）         |
| `pnpm test`         | `vscode-test`（先触发 `pretest`: compile + lint）     | 运行 `src/test/` Mocha 集成测试（需明确要求） |
| `pnpm docs:dev`     | `vitepress dev docs`                                  | 本地预览 VitePress 文档站                     |
| `pnpm docs:build`   | `vitepress build docs`                                | 构建 VitePress 文档站（**默认不主动跑**）     |
| `pnpm package:vsix` | `pnpm compile && node scripts/prepare-vsix-stage.cjs` | 准备 VSIX 打包暂存目录（**默认不主动跑**）    |
| `pnpm release:dry`  | `standard-version --dry-run`                          | 预演 changelog 与版本号变更                   |

纯文档改动（如只改 `AGENTS.md` 或 `.agents/`）不需要跑构建或测试，核对链接有效性、`git status --short` 与格式即可。

## 静态规范核对项

提交前或代码 review 时重点核对：

- **禁止 `any`**：`eslint.config.mjs` 已配置 `@typescript-eslint/no-explicit-any: error` 与 `@typescript-eslint/use-unknown-in-catch-callback-variable: error`。
- **禁止循环内注册测试**：不得在 `for` / `while` / `forEach` 内调用 `test` / `it` / `describe` / `suite`，每个用例须显式书写（`no-restricted-syntax` 已拦截）。
- **分层依赖**：确认 `Domain` 未引入 `vscode`、`Presentation` 未直接依赖数据库驱动。
- **无旧兼容分支**：确认未引入 `a ?? b ?? legacyC` 式旧 PPZ 兜底。
- **中文 JSDoc**：新增或修改的变量、方法按语义补全中文 JSDoc。
- **连接安全**：确认密码仅走 `SecretStorage`，未进入普通配置或远端同步载荷。

## Todo 与 Changelog 检查

- 若本次改动完成了 `.agents/todolist.md` 中的某项能力，在对应条目后追加 `✅`（未彻底完成不提前打勾）。
- 若涉及新功能或发版，确认提交信息符合 Conventional Commits，规则见 `.agents/changelog-automation.md`。

## 交付说明清单

最终回复至少包含：

- 改了什么。
- 为什么这么改。
- 验证了什么（若按规则未执行 `pnpm compile` / `pnpm test`，明确写明）。
- 没有验证什么或还依赖哪些外部环境（如真实 MySQL / PostgreSQL / MSSQL 实例、VS Code 宿主环境等）。
