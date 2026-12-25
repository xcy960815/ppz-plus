import { randomUUID } from "node:crypto";

import * as vscode from "vscode";

import type { SaveConnectionConfigUseCase } from "../../application/useCases/connections/SaveConnectionConfigUseCase";
import type { TestConnectionUseCase } from "../../application/useCases/connections/TestConnectionUseCase";
import type {
  ConnectionConfig,
  ConnectionInputMode,
  MysqlConnectionConfig,
  PostgreSqlConnectionConfig,
} from "../../domain/connections/ConnectionConfig";
import {
  validateMysqlUrl,
  validatePostgreSqlUrl,
} from "../../domain/connections/ConnectionUrlValidator";
import type { ExtensionCommand } from "./ExtensionCommand";
import { DatabaseConnectionsTreeDataProvider } from "../explorer/DatabaseConnectionsTreeDataProvider";
import { Sqlite3ConnectionsTreeDataProvider } from "../explorer/Sqlite3ConnectionsTreeDataProvider";
import type { ConnectionFormMode } from "../connections/ConnectionFormHtml";
import { ConnectionFormPanel, parseConnectionPort } from "../connections/ConnectionFormPanel";

/**
 * 通过 VS Code Webview 表单创建、编辑或查看数据库连接配置。
 */
export class AddConnectionCommand implements ExtensionCommand {
  /**
   * 保存 VS Code 命令标识。
   */
  public static readonly id = "ppz-plus.addConnection";

  /**
   * 通过命令契约暴露命令标识。
   */
  public readonly id = AddConnectionCommand.id;

  /**
   * 负责打开并驱动连接表单 Webview 的面板控制器。
   */
  private readonly formPanel: ConnectionFormPanel;

  /**
   * 创建新增连接命令。
   *
   * @param saveConnectionConfigUseCase 用于持久化新连接的用例。
   * @param testConnectionUseCase 用于测试新连接可达性的用例。
   * @param treeDataProvider 用于刷新混合数据库连接树。
   * @param sqlite3TreeDataProvider 用于刷新 SQLite3 连接树。
   */
  public constructor(
    saveConnectionConfigUseCase: SaveConnectionConfigUseCase,
    testConnectionUseCase: TestConnectionUseCase,
    treeDataProvider: DatabaseConnectionsTreeDataProvider,
    sqlite3TreeDataProvider: Sqlite3ConnectionsTreeDataProvider,
  ) {
    this.formPanel = new ConnectionFormPanel(
      saveConnectionConfigUseCase,
      testConnectionUseCase,
      treeDataProvider,
      sqlite3TreeDataProvider,
    );
  }

  /**
   * 向 VS Code 注册命令。
   *
   * @returns {vscode.Disposable} 命令注册的可释放句柄。
   */
  public register(): vscode.Disposable {
    return vscode.commands.registerCommand(
      this.id,
      (initialConnection?: ConnectionConfig, formMode?: ConnectionFormMode) => {
        const mode: ConnectionFormMode = initialConnection ? (formMode ?? "edit") : "create";

        this.formPanel.open({
          mode,
          initialConnection,
        });
      },
    );
  }

  /**
   * 提示用户填写 MySQL 连接详情。
   *
   * @param {ConnectionInputMode} mode 用户选择的连接输入模式。
   * @param {MysqlConnectionConfig} existingConfig 编辑时已有的连接配置。
   * @returns {Promise<MysqlConnectionConfig | undefined>} 最终得到的 MySQL 连接配置。
   */
  public static async collectMySqlConfig(
    mode: ConnectionInputMode,
    existingConfig?: MysqlConnectionConfig,
  ): Promise<MysqlConnectionConfig | undefined> {
    const name = await vscode.window.showInputBox({
      title: "PPZ Plus: MySQL 连接名称",
      prompt: "输入连接显示名称",
      value: existingConfig?.name ?? "MySQL 连接",
      validateInput: (value) => (value.trim().length > 0 ? undefined : "请输入连接名称。"),
    });
    if (!name) {
      return undefined;
    }

    const connectionId = existingConfig?.id ?? randomUUID();

    if (mode === "url") {
      const url = await vscode.window.showInputBox({
        title: "PPZ Plus: MySQL 连接 URL",
        prompt: "输入 mysql:// 连接 URL",
        value:
          existingConfig?.mode === "url"
            ? existingConfig.url
            : "mysql://root:password@127.0.0.1:3306/mysql",
        validateInput: (value) => validateMysqlUrl(value),
      });
      if (!url) {
        return undefined;
      }

      return {
        id: connectionId,
        engine: "mysql",
        mode: "url",
        name: name.trim(),
        url,
      };
    }

    const host = await vscode.window.showInputBox({
      title: "PPZ Plus: MySQL Host",
      prompt: "输入 MySQL 服务 host",
      value: existingConfig?.mode === "parameters" ? existingConfig.host : "127.0.0.1",
      validateInput: (value) => (value.trim().length > 0 ? undefined : "请输入 host。"),
    });
    if (!host) {
      return undefined;
    }

    const portInput = await vscode.window.showInputBox({
      title: "PPZ Plus: MySQL Port",
      prompt: "输入 MySQL 服务端口",
      value: existingConfig?.mode === "parameters" ? String(existingConfig.port) : "3306",
      validateInput: (value) =>
        parseConnectionPort(value) === undefined ? "port 必须是正整数。" : undefined,
    });
    if (!portInput) {
      return undefined;
    }

    const username = await vscode.window.showInputBox({
      title: "PPZ Plus: MySQL User",
      prompt: "输入 MySQL 用户名",
      value: existingConfig?.mode === "parameters" ? existingConfig.username : "root",
      validateInput: (value) => (value.trim().length > 0 ? undefined : "请输入 user。"),
    });
    if (!username) {
      return undefined;
    }

    const password = await vscode.window.showInputBox({
      title: "PPZ Plus: MySQL Password",
      prompt: "输入 MySQL 密码（可选）",
      password: true,
      value: existingConfig?.mode === "parameters" ? (existingConfig.password ?? "") : "",
    });
    if (password === undefined) {
      return undefined;
    }

    const database = await vscode.window.showInputBox({
      title: "PPZ Plus: 默认 Database",
      prompt: "输入默认 database（可选）",
      value: existingConfig?.mode === "parameters" ? (existingConfig.database ?? "") : "",
    });
    if (database === undefined) {
      return undefined;
    }

    return {
      id: connectionId,
      engine: "mysql",
      mode: "parameters",
      name: name.trim(),
      host: host.trim(),
      port: parseConnectionPort(portInput) ?? 3306,
      username: username.trim(),
      password: password || undefined,
      database: database.trim() || undefined,
    };
  }

  /**
   * 提示用户填写 PostgreSQL 连接详情。
   *
   * @param {ConnectionInputMode} mode 用户选择的连接输入模式。
   * @param {PostgreSqlConnectionConfig} existingConfig 编辑时已有的连接配置。
   * @returns {Promise<PostgreSqlConnectionConfig | undefined>} 最终得到的 PostgreSQL 连接配置。
   */
  public static async collectPostgreSqlConfig(
    mode: ConnectionInputMode,
    existingConfig?: PostgreSqlConnectionConfig,
  ): Promise<PostgreSqlConnectionConfig | undefined> {
    const name = await vscode.window.showInputBox({
      title: "PPZ Plus: PostgreSQL 连接名称",
      prompt: "输入连接显示名称",
      value: existingConfig?.name ?? "PostgreSQL 连接",
      validateInput: (value) => (value.trim().length > 0 ? undefined : "请输入连接名称。"),
    });
    if (!name) {
      return undefined;
    }

    const connectionId = existingConfig?.id ?? randomUUID();

    if (mode === "url") {
      const url = await vscode.window.showInputBox({
        title: "PPZ Plus: PostgreSQL 连接 URL",
        prompt: "输入 postgresql:// 或 postgres:// 连接 URL",
        value:
          existingConfig?.mode === "url"
            ? existingConfig.url
            : "postgresql://postgres:password@127.0.0.1:5432/postgres",
        validateInput: (value) => validatePostgreSqlUrl(value),
      });
      if (!url) {
        return undefined;
      }

      return {
        id: connectionId,
        engine: "postgresql",
        mode: "url",
        name: name.trim(),
        url,
      };
    }

    const host = await vscode.window.showInputBox({
      title: "PPZ Plus: PostgreSQL Host",
      prompt: "输入 PostgreSQL 服务 host",
      value: existingConfig?.mode === "parameters" ? existingConfig.host : "127.0.0.1",
      validateInput: (value) => (value.trim().length > 0 ? undefined : "请输入 host。"),
    });
    if (!host) {
      return undefined;
    }

    const portInput = await vscode.window.showInputBox({
      title: "PPZ Plus: PostgreSQL Port",
      prompt: "输入 PostgreSQL 服务端口",
      value: existingConfig?.mode === "parameters" ? String(existingConfig.port) : "5432",
      validateInput: (value) =>
        parseConnectionPort(value) === undefined ? "port 必须是正整数。" : undefined,
    });
    if (!portInput) {
      return undefined;
    }

    const username = await vscode.window.showInputBox({
      title: "PPZ Plus: PostgreSQL User",
      prompt: "输入 PostgreSQL 用户名",
      value: existingConfig?.mode === "parameters" ? existingConfig.username : "postgres",
      validateInput: (value) => (value.trim().length > 0 ? undefined : "请输入 user。"),
    });
    if (!username) {
      return undefined;
    }

    const password = await vscode.window.showInputBox({
      title: "PPZ Plus: PostgreSQL Password",
      prompt: "输入 PostgreSQL 密码（可选）",
      password: true,
      value: existingConfig?.mode === "parameters" ? (existingConfig.password ?? "") : "",
    });
    if (password === undefined) {
      return undefined;
    }

    const database = await vscode.window.showInputBox({
      title: "PPZ Plus: 默认 Database",
      prompt: "输入默认 database（可选）",
      value:
        existingConfig?.mode === "parameters"
          ? (existingConfig.database ?? "postgres")
          : "postgres",
    });
    if (database === undefined) {
      return undefined;
    }

    return {
      id: connectionId,
      engine: "postgresql",
      mode: "parameters",
      name: name.trim(),
      host: host.trim(),
      port: parseConnectionPort(portInput) ?? 5432,
      username: username.trim(),
      password: password || undefined,
      database: database.trim() || undefined,
    };
  }
}
