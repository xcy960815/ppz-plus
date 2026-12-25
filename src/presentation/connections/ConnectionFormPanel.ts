import { randomUUID } from "node:crypto";
import * as path from "node:path";

import * as vscode from "vscode";

import type { SaveConnectionConfigUseCase } from "../../application/useCases/connections/SaveConnectionConfigUseCase";
import type { TestConnectionUseCase } from "../../application/useCases/connections/TestConnectionUseCase";
import type {
  ConnectionConfig,
  ConnectionInputMode,
} from "../../domain/connections/ConnectionConfig";
import { validateConnectionUrlForEngine } from "../../domain/connections/ConnectionUrlValidator";
import {
  describeConnectionEngine,
  withConnectionTestProgress,
} from "../commands/ConnectionProgressPresenter";
import { extractUserErrorMessage, showUserErrorMessage } from "../commands/UserErrorPresenter";
import { DatabaseConnectionsTreeDataProvider } from "../explorer/DatabaseConnectionsTreeDataProvider";
import { Sqlite3ConnectionsTreeDataProvider } from "../explorer/Sqlite3ConnectionsTreeDataProvider";
import { renderConnectionFormHtml, type ConnectionFormContext } from "./ConnectionFormHtml";

/**
 * 描述连接表单 Webview 发回的保存动作。
 */
interface ConnectionFormSaveMessage {
  readonly type: "save" | "saveAndTest";
  readonly payload: ConnectionFormPayload;
}

/**
 * 描述连接表单请求选择 SQLite3 文件的消息。
 */
interface ConnectionFormSelectSqlite3FileMessage {
  readonly type: "selectSqlite3File";
}

/**
 * 描述连接表单 Webview 发回的原始字段。
 */
interface ConnectionFormPayload {
  readonly engine: ConnectionConfig["engine"];
  readonly name: string;
  readonly mode: Extract<ConnectionInputMode, "parameters" | "url">;
  readonly host: string;
  readonly port: string;
  readonly username: string;
  readonly password: string;
  readonly database: string;
  readonly url: string;
  readonly dbPath: string;
  readonly encrypt: boolean;
  readonly trustServerCertificate: boolean;
  readonly ssl: boolean;
}

/**
 * 描述连接表单 Webview 可发送的消息。
 */
type ConnectionFormMessage = ConnectionFormSaveMessage | ConnectionFormSelectSqlite3FileMessage;

/**
 * 解析端口输入字符串为正整数。
 *
 * @param {string} value 原始端口值。
 * @returns {number | undefined} 有效时返回解析出的端口号。
 */
export function parseConnectionPort(value: string): number | undefined {
  const parsedPort = Number(value);
  return Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : undefined;
}

/**
 * 负责打开数据库连接表单 Webview 并处理保存、测试与文件选择交互。
 */
export class ConnectionFormPanel {
  /**
   * 连接表单 Webview 的稳定 viewType 契约。
   */
  public static readonly viewType = "ppzPlus.addMySqlConnection";

  /**
   * 创建连接表单面板控制器。
   *
   * @param saveConnectionConfigUseCase 用于持久化连接的用例。
   * @param testConnectionUseCase 用于测试连接可达性的用例。
   * @param treeDataProvider 用于刷新混合数据库连接树。
   * @param sqlite3TreeDataProvider 用于刷新 SQLite3 连接树。
   */
  public constructor(
    private readonly saveConnectionConfigUseCase: SaveConnectionConfigUseCase,
    private readonly testConnectionUseCase: TestConnectionUseCase,
    private readonly treeDataProvider: DatabaseConnectionsTreeDataProvider,
    private readonly sqlite3TreeDataProvider: Sqlite3ConnectionsTreeDataProvider,
  ) {}

  /**
   * 打开数据库连接表单面板。
   *
   * @param {ConnectionFormContext} context 连接表单打开时的上下文。
   */
  public open(context: ConnectionFormContext): void {
    const panelTitle =
      context.mode === "details"
        ? `连接详情：${context.initialConnection?.name ?? ""}`
        : context.mode === "edit"
          ? `编辑连接：${context.initialConnection?.name ?? ""}`
          : "创建连接";
    const panel = vscode.window.createWebviewPanel(
      ConnectionFormPanel.viewType,
      panelTitle,
      vscode.ViewColumn.Active,
      {
        enableScripts: true,
      },
    );

    panel.webview.html = renderConnectionFormHtml(panel.webview.cspSource, context);
    panel.webview.onDidReceiveMessage(async (message: ConnectionFormMessage) => {
      await this.handleMessage(panel, message, context);
    });
  }

  /**
   * 处理连接表单 Webview 发回的消息。
   *
   * @param {vscode.WebviewPanel} panel 当前连接表单面板。
   * @param {ConnectionFormMessage} message Webview 发回的表单消息。
   * @param {ConnectionFormContext} context 连接表单打开时的上下文。
   */
  private async handleMessage(
    panel: vscode.WebviewPanel,
    message: ConnectionFormMessage,
    context: ConnectionFormContext,
  ): Promise<void> {
    if (context.mode === "details") {
      return;
    }

    if (message.type === "selectSqlite3File") {
      await this.handleSqlite3FileSelection(panel);
      return;
    }

    const config = this.createConfigFromPayload(message.payload, context.initialConnection);
    if (!config.success) {
      await vscode.window.showErrorMessage(config.errorMessage);
      return;
    }

    try {
      await this.saveConnectionConfigUseCase.execute(config.value);
    } catch (error) {
      await showUserErrorMessage({
        operation: `保存 ${describeConnectionEngine(config.value)} 连接`,
        error,
      });
      return;
    }

    this.treeDataProvider.refresh();
    this.sqlite3TreeDataProvider.refresh();

    const verb = context.mode === "edit" ? "更新" : "保存";
    const engineLabel = describeConnectionEngine(config.value);

    if (message.type === "saveAndTest") {
      try {
        await withConnectionTestProgress(config.value, () =>
          this.testConnectionUseCase.execute(config.value),
        );
        await vscode.window.showInformationMessage(
          `已${verb}并连接到 ${engineLabel} 连接“${config.value.name}”。`,
        );
        panel.dispose();
      } catch (error) {
        await vscode.window.showWarningMessage(
          `已${verb}“${config.value.name}”，但连接测试失败：${extractUserErrorMessage(error)}`,
        );
      }
      return;
    }

    await vscode.window.showInformationMessage(
      `已${verb} ${engineLabel} 连接“${config.value.name}”。`,
    );
    panel.dispose();
  }

  /**
   * 打开 SQLite3 数据库文件选择器，并把结果回填到 Webview。
   *
   * @param {vscode.WebviewPanel} panel 当前连接表单面板。
   */
  private async handleSqlite3FileSelection(panel: vscode.WebviewPanel): Promise<void> {
    const selectedFiles = await vscode.window.showOpenDialog({
      title: "PPZ Plus: 选择 SQLite3 数据库文件",
      canSelectFiles: true,
      canSelectFolders: false,
      canSelectMany: false,
      filters: {
        SQLite3: ["db", "sqlite", "sqlite3"],
        All: ["*"],
      },
    });
    const selectedFile = selectedFiles?.[0];

    if (!selectedFile) {
      return;
    }

    const dbPath = selectedFile.fsPath;
    await panel.webview.postMessage({
      type: "sqlite3FileSelected",
      dbPath,
      suggestedName: path.basename(dbPath, path.extname(dbPath)),
    });
  }

  /**
   * 将 Webview 表单字段转换为经过边界校验的连接配置。
   *
   * @param {ConnectionFormPayload} payload Webview 发回的原始字段。
   * @param {ConnectionConfig | undefined} existingConnection 编辑时已有的连接配置。
   * @returns 转换成功时返回连接配置，否则返回错误信息。
   */
  private createConfigFromPayload(
    payload: ConnectionFormPayload,
    existingConnection?: ConnectionConfig,
  ):
    | {
        readonly success: true;
        readonly value: ConnectionConfig;
      }
    | {
        readonly success: false;
        readonly errorMessage: string;
      } {
    const name = payload.name.trim();
    if (name.length === 0) {
      return { success: false, errorMessage: "请输入连接名称。" };
    }

    const id = existingConnection?.id ?? randomUUID();

    if (payload.engine === "sqlite3") {
      const dbPath = payload.dbPath.trim();
      if (dbPath.length === 0) {
        return { success: false, errorMessage: "请选择 SQLite3 数据库文件。" };
      }

      return {
        success: true,
        value: { id, engine: "sqlite3", mode: "file", name, dbPath },
      };
    }

    if (payload.mode === "url") {
      const urlValidation = validateConnectionUrlForEngine(payload.engine, payload.url);
      if (urlValidation) {
        return { success: false, errorMessage: urlValidation };
      }

      return {
        success: true,
        value: { id, engine: payload.engine, mode: "url", name, url: payload.url.trim() },
      };
    }

    const host = payload.host.trim();
    if (host.length === 0) {
      return { success: false, errorMessage: "请输入 host。" };
    }

    const port = parseConnectionPort(payload.port);
    if (port === undefined) {
      return { success: false, errorMessage: "port 必须是正整数。" };
    }

    const username = payload.username.trim();
    if (username.length === 0) {
      return { success: false, errorMessage: "请输入 user。" };
    }

    const baseParameters = {
      id,
      mode: "parameters" as const,
      name,
      host,
      port,
      username,
      password: payload.password || undefined,
      database: payload.database.trim() || undefined,
    };

    if (payload.engine === "mssql") {
      return {
        success: true,
        value: {
          ...baseParameters,
          engine: "mssql",
          encrypt: payload.encrypt,
          trustServerCertificate: payload.trustServerCertificate,
        },
      };
    }

    if (payload.engine === "cockroachdb") {
      return {
        success: true,
        value: {
          ...baseParameters,
          engine: "cockroachdb",
          ssl: payload.ssl,
        },
      };
    }

    return {
      success: true,
      value: {
        ...baseParameters,
        engine: payload.engine,
      },
    };
  }
}
