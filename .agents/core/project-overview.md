# 项目总览与架构约束

更新时间：2026-12-25

本文件吸收并归位原 `.agents/architecture.md`，记录 `ppz-plus` 的分层边界、真实目录职责、依赖方向与核心子系统设计。项目定位、长期共识与数据库推进顺序另见 `.agents/project-memory.md`。

## 分层边界

| 层             | 职责                                                           | 依赖方向                          |
| -------------- | -------------------------------------------------------------- | --------------------------------- |
| Presentation   | VS Code 命令、Tree View、Webview Panel、通知、进度和 QuickPick | → Application                     |
| Application    | Use case 编排、参数校验、接口定义、多服务协调                  | → Domain                          |
| Domain         | 纯数据模型、能力声明、导入导出模型、查询结果模型               | 无外部依赖                        |
| Infrastructure | 驱动封装、存储实现、文件系统、同步实现、运行时适配             | → Domain，并实现 Application 接口 |

## 核心架构规则

- `Presentation` 只负责 VS Code UI 入口，不直接做数据库逻辑。
- `Application` 负责编排 use case，不直接依赖具体数据库驱动。
- `Domain` 不依赖 `vscode`、数据库驱动或 Node 运行时细节。
- `Infrastructure` 封装驱动、存储、文件、任务执行与远端同步，不引用 `Presentation`。
- `Application` 定义接口，`Infrastructure` 实现接口。
- 导入导出必须是独立子系统，不挂在 UI 或单一连接对象上。

## 当前项目结构

```text
src/
  extension.ts
  presentation/
    bootstrap/       # 插件激活与依赖组装
    commands/        # 命令注册与入口（连接/导出/导入/同步/日志等）
    explorer/        # Tree View 与节点展示
    import/          # 导入确认面板等表现层交互
    shared/          # 表现层共享辅助（如 Webview HTML 辅助）
    sql/             # 各引擎 SQL 终端 Webview Panel 与消息定义
    tableData/       # 表数据查看 Webview Panel
  application/
    capabilities/    # 数据库能力目录（DatabaseCapabilityCatalog）
    connections/     # 连接仓储、测试器、加解密与同步接口
    export/          # 导出编排
    import/          # 导入编排
    mssql/           # MSSQL 应用层接口
    mysql/           # MySQL 应用层接口
    postgresql/      # PostgreSQL 应用层接口
    sqlite3/         # SQLite3 应用层接口
    shared/          # 应用层共享契约（如 TableDataTypes）
    useCases/        # 用例编排
  domain/
    capabilities/    # 能力声明模型
    connections/     # 连接模型与 URL 校验
    database/        # 数据库元模型
    export/          # 导出模型
    import/          # 导入模型
    query/           # 查询结果模型
    tasks/           # 任务日志模型
  infrastructure/
    capabilities/    # 能力实现
    connections/     # 连接仓储实现
    files/           # 文件读写与输出
    mssql/           # MSSQL 驱动适配（mssql）
    mysql/           # MySQL 驱动适配（mysql2）
    postgresql/      # PostgreSQL 驱动适配（pg）
    sqlite3/         # SQLite3 驱动适配（@vscode/sqlite3）
    shared/          # 基础设施共享实现
    storage/         # 本地持久化与 SecretStorage 封装
    sync/            # 连接配置远端同步实现
  test/
    application/
    domain/
    infrastructure/
    presentation/
docs/                # VitePress 对外文档站（非临时文档）
scripts/             # pnpm 约束、mocha 文件报告与 VSIX 打包预备脚本
```

## 子系统职责

### 命令系统

应负责：用户入口、参数收集、调用 use case。

不应负责：直接操作连接对象、直接刷新 Tree、直接执行 SQL。

### Tree View

应负责：展示资源树、根据节点类型绑定命令、拉取树节点 DTO。

不应负责：持有数据库连接、直接发起导出、维护业务状态。

### Webview

应负责：用户交互、展示查询结果、发送结构化请求（严格按消息类型收窄校验）。

不应负责：自己定义数据库能力规则、直接决定驱动行为。

### 数据库适配层

不要使用单一“大连接类”。能力按接口拆分：

- `ConnectionTester`
- `MetadataProvider`
- `SqlExecutor`
- `TableDataProvider`
- `ExportProvider`
- `ImportProvider`

每个数据库按能力实现，不支持的能力通过 capability 声明或入口限制明确表达。

### 导入导出层

导入导出是独立子系统，职责包括：

- 导出目标解析与格式选择
- DDL/DML 生成
- 结果写入策略
- 导入源解析与导入执行任务
- 失败恢复与日志

## 连接存储策略

- 连接配置存储拆分为“可上传的非敏感配置”和“仅本机保存的敏感信息”两部分。
- 密码等敏感字段统一放在 VS Code `SecretStorage`，不进入远端同步载荷。
- 本地连接列表由统一的连接仓储接口提供，仓储负责把非敏感配置与本机密码重新拼装成运行时连接对象。
- 远端同步不依赖 VS Code 自动设置同步；由扩展显式提供“上传连接配置”“拉取连接配置”命令控制。
- 远端同步接口定义在 `Application` 层（`ConnectionSyncStore`、`ConnectionSyncPayload`），具体后端实现在 `Infrastructure` 层（`src/infrastructure/sync/`）。
- 表现层在连接被实际使用、或手动拉取完成后发现缺少本机密码时，再提示用户补录，不在领域层写兼容兜底。

## 关联仓库

- 旧 PPZ 仓库：`/Users/opera/Documents/my-repositories/vscode`（仅作为产品能力需求和视觉/交互参考，不复用实现代码）。
