import * as vscode from "vscode";

import {
  buildWebviewCspMeta,
  createWebviewNonce,
  escapeHtml,
  escapeHtmlAttribute,
} from "../shared/WebviewHtml";

/**
 * 描述 SQL 文件执行确认页需要展示的内容。
 */
export interface SqlFileImportConfirmationInput {
  readonly connectionName: string;
  readonly connectionTarget: string;
  readonly databaseName?: string;
  readonly fileName: string;
  readonly totalLines: number;
  readonly previewText: string;
}

/**
 * 描述 SQL 文件执行确认页发回的动作。
 */
interface SqlFileImportConfirmationMessage {
  readonly type: "confirm" | "cancel";
}

/**
 * 使用独立 Webview 展示 SQL 文件执行确认信息。
 */
export class SqlFileImportConfirmationPanel {
  /**
   * 打开 SQL 文件执行确认页并等待用户选择。
   *
   * @param {SqlFileImportConfirmationInput} input 确认页展示内容。
   * @returns {Promise<boolean>} 用户是否确认执行 SQL 文件。
   */
  public async show(input: SqlFileImportConfirmationInput): Promise<boolean> {
    const panel = vscode.window.createWebviewPanel(
      "ppzPlus.mysqlSqlFileImportConfirmation",
      `执行 SQL：${input.fileName}`,
      vscode.ViewColumn.Active,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
      },
    );

    panel.webview.html = this.renderHtml(panel.webview.cspSource, input);

    return new Promise<boolean>((resolve) => {
      let settled = false;

      /**
       * 完成当前确认流程，避免消息和面板关闭事件重复返回结果。
       *
       * @param {boolean} confirmed 用户是否确认执行。
       */
      const finish = (confirmed: boolean): void => {
        if (settled) {
          return;
        }

        settled = true;
        resolve(confirmed);
      };

      panel.webview.onDidReceiveMessage((message: unknown) => {
        if (!this.isConfirmationMessage(message)) {
          return;
        }

        finish(message.type === "confirm");
        panel.dispose();
      });
      panel.onDidDispose(() => finish(false));
    });
  }

  /**
   * 判断 Webview 消息是否为受支持的确认动作。
   *
   * @param {unknown} message Webview 发回的原始消息。
   * @returns {message is SqlFileImportConfirmationMessage} 是否为确认页动作消息。
   */
  private isConfirmationMessage(message: unknown): message is SqlFileImportConfirmationMessage {
    if (!message || typeof message !== "object" || !("type" in message)) {
      return false;
    }

    return message.type === "confirm" || message.type === "cancel";
  }

  /**
   * 渲染 SQL 文件执行确认页。
   *
   * @param {string} cspSource 当前 Webview 的资源来源。
   * @param {SqlFileImportConfirmationInput} input 确认页展示内容。
   * @returns {string} 完整 Webview HTML。
   */
  private renderHtml(cspSource: string, input: SqlFileImportConfirmationInput): string {
    const nonce = createWebviewNonce();
    const previewLines = input.previewText.split(/\r\n|\r|\n/);
    const riskLabels = this.detectRiskLabels(input.previewText);
    const databaseName = input.databaseName?.trim() || "未指定";
    const previewNote =
      input.totalLines > previewLines.length
        ? `当前展示前 ${previewLines.length} 行，确认后将执行文件全部 ${input.totalLines} 行内容。`
        : `确认后将执行文件全部 ${input.totalLines} 行内容。`;
    const codeHtml = previewLines
      .map(
        (line, index) => `
          <div class="code-line">
            <span class="line-number">${index + 1}</span>
            <span class="line-content">${escapeHtml(line) || "&nbsp;"}</span>
          </div>`,
      )
      .join("");
    const riskHtml = riskLabels
      .map((label) => `<span class="risk-chip">${escapeHtml(label)}</span>`)
      .join("");

    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  ${buildWebviewCspMeta(cspSource, nonce)}
  <title>执行 SQL 文件</title>
  <style>
    :root {
      color-scheme: light dark;
    }

    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      padding: 32px;
      background: var(--vscode-editor-background);
      color: var(--vscode-editor-foreground);
      font-family: var(--vscode-font-family);
      font-size: var(--vscode-font-size);
    }

    .confirmation-card {
      width: min(920px, 100%);
      margin: 0 auto;
      overflow: hidden;
      border: 1px solid var(--vscode-widget-border, var(--vscode-panel-border));
      border-radius: 10px;
      background: var(--vscode-sideBar-background, var(--vscode-editor-background));
      box-shadow: 0 10px 28px rgba(0, 0, 0, .18);
    }

    .header {
      display: flex;
      align-items: flex-start;
      gap: 14px;
      padding: 22px 24px 18px;
      border-bottom: 1px solid var(--vscode-widget-border, var(--vscode-panel-border));
    }

    .header-icon {
      display: grid;
      width: 38px;
      height: 38px;
      flex: 0 0 auto;
      place-items: center;
      border-radius: 50%;
      background: color-mix(in srgb, var(--vscode-editorWarning-foreground) 16%, transparent);
      color: var(--vscode-editorWarning-foreground);
      font-size: 20px;
    }

    h1 {
      margin: 0 0 6px;
      font-size: 18px;
      line-height: 1.35;
    }

    .subtitle {
      margin: 0;
      color: var(--vscode-descriptionForeground);
      line-height: 1.5;
    }

    .content {
      display: grid;
      gap: 18px;
      padding: 20px 24px 24px;
    }

    .metadata {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px 20px;
      margin: 0;
    }

    .metadata-item {
      min-width: 0;
      padding: 12px 14px;
      border: 1px solid var(--vscode-widget-border, var(--vscode-panel-border));
      border-radius: 6px;
      background: var(--vscode-editor-background);
    }

    .metadata dt {
      margin-bottom: 5px;
      color: var(--vscode-descriptionForeground);
      font-size: 12px;
    }

    .metadata dd {
      margin: 0;
      overflow: hidden;
      font-weight: 600;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .warning {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 12px 14px;
      border: 1px solid color-mix(in srgb, var(--vscode-editorWarning-foreground) 45%, transparent);
      border-radius: 6px;
      background: color-mix(in srgb, var(--vscode-editorWarning-foreground) 9%, transparent);
      line-height: 1.5;
    }

    .warning strong {
      display: block;
      margin-bottom: 2px;
    }

    .risk-list {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 8px;
    }

    .risk-chip {
      padding: 2px 8px;
      border: 1px solid color-mix(in srgb, var(--vscode-editorWarning-foreground) 40%, transparent);
      border-radius: 999px;
      color: var(--vscode-editorWarning-foreground);
      font-size: 12px;
    }

    .preview-header {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 8px;
    }

    .preview-title {
      font-weight: 600;
    }

    .preview-note {
      color: var(--vscode-descriptionForeground);
      font-size: 12px;
      text-align: right;
    }

    .code-view {
      max-height: 380px;
      overflow: auto;
      border: 1px solid var(--vscode-widget-border, var(--vscode-panel-border));
      border-radius: 6px;
      background: var(--vscode-textCodeBlock-background, var(--vscode-editor-background));
      font-family: var(--vscode-editor-font-family, monospace);
      font-size: var(--vscode-editor-font-size, 13px);
      line-height: 1.65;
    }

    .code-line {
      display: grid;
      grid-template-columns: 48px minmax(max-content, 1fr);
      min-height: 1.65em;
    }

    .code-line:hover {
      background: var(--vscode-list-hoverBackground);
    }

    .line-number {
      padding: 0 12px 0 8px;
      border-right: 1px solid var(--vscode-widget-border, var(--vscode-panel-border));
      color: var(--vscode-editorLineNumber-foreground);
      text-align: right;
      user-select: none;
    }

    .line-content {
      padding: 0 12px;
      white-space: pre;
    }

    .actions {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 10px;
      padding: 14px 24px;
      border-top: 1px solid var(--vscode-widget-border, var(--vscode-panel-border));
      background: var(--vscode-sideBar-background, var(--vscode-editor-background));
    }

    button {
      min-width: 92px;
      min-height: 32px;
      padding: 5px 14px;
      border: 1px solid transparent;
      border-radius: 2px;
      font: inherit;
      cursor: pointer;
    }

    button:focus-visible {
      outline: 1px solid var(--vscode-focusBorder);
      outline-offset: 2px;
    }

    button:disabled {
      cursor: default;
      opacity: .65;
    }

    .secondary {
      border-color: var(--vscode-button-secondaryBackground);
      background: var(--vscode-button-secondaryBackground);
      color: var(--vscode-button-secondaryForeground);
    }

    .secondary:hover:not(:disabled) {
      background: var(--vscode-button-secondaryHoverBackground);
    }

    .primary {
      background: var(--vscode-button-background);
      color: var(--vscode-button-foreground);
    }

    .primary:hover:not(:disabled) {
      background: var(--vscode-button-hoverBackground);
    }

    .shortcut {
      margin-right: auto;
      color: var(--vscode-descriptionForeground);
      font-size: 12px;
    }

    @media (max-width: 680px) {
      body {
        padding: 14px;
      }

      .metadata {
        grid-template-columns: 1fr;
      }

      .preview-header {
        align-items: flex-start;
        flex-direction: column;
        gap: 4px;
      }

      .preview-note {
        text-align: left;
      }

      .shortcut {
        display: none;
      }
    }
  </style>
</head>
<body>
  <main class="confirmation-card">
    <header class="header">
      <div class="header-icon" aria-hidden="true">!</div>
      <div>
        <h1>执行 SQL 文件</h1>
        <p class="subtitle">请确认目标连接和 SQL 内容。执行后可能修改数据库结构或数据。</p>
      </div>
    </header>

    <section class="content">
      <dl class="metadata">
        <div class="metadata-item">
          <dt>目标连接</dt>
          <dd title="${escapeHtmlAttribute(input.connectionName)}">${escapeHtml(input.connectionName)}</dd>
        </div>
        <div class="metadata-item">
          <dt>连接地址</dt>
          <dd title="${escapeHtmlAttribute(input.connectionTarget)}">${escapeHtml(input.connectionTarget)}</dd>
        </div>
        <div class="metadata-item">
          <dt>数据库</dt>
          <dd title="${escapeHtmlAttribute(databaseName)}">${escapeHtml(databaseName)}</dd>
        </div>
        <div class="metadata-item">
          <dt>SQL 文件</dt>
          <dd title="${escapeHtmlAttribute(input.fileName)}">${escapeHtml(input.fileName)}</dd>
        </div>
      </dl>

      <div class="warning" role="alert">
        <span aria-hidden="true">⚠</span>
        <div>
          <strong>执行前请确认已备份重要数据</strong>
          <span>SQL 文件将直接在目标连接上执行，部分操作可能无法撤销。</span>
          ${riskHtml ? `<div class="risk-list" aria-label="检测到的高风险操作">${riskHtml}</div>` : ""}
        </div>
      </div>

      <section aria-labelledby="sql-preview-title">
        <div class="preview-header">
          <span class="preview-title" id="sql-preview-title">SQL 预览</span>
          <span class="preview-note">${escapeHtml(previewNote)}</span>
        </div>
        <div class="code-view" role="region" aria-label="SQL 文件内容预览" tabindex="0">${codeHtml}</div>
      </section>
    </section>

    <footer class="actions">
      <span class="shortcut">Esc 取消 · Ctrl/Cmd + Enter 执行</span>
      <button class="secondary" id="cancelButton" type="button">取消</button>
      <button class="primary" id="confirmButton" type="button">确认执行</button>
    </footer>
  </main>

  <script nonce="${nonce}">
    const vscode = acquireVsCodeApi();
    const cancelButton = document.getElementById('cancelButton');
    const confirmButton = document.getElementById('confirmButton');

    function submit(type) {
      cancelButton.disabled = true;
      confirmButton.disabled = true;
      vscode.postMessage({ type });
    }

    cancelButton.addEventListener('click', () => submit('cancel'));
    confirmButton.addEventListener('click', () => submit('confirm'));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        submit('cancel');
        return;
      }

      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        submit('confirm');
      }
    });
    confirmButton.focus();
  </script>
</body>
</html>`;
  }

  /**
   * 从预览内容中识别需要显著提醒的 SQL 操作。
   *
   * @param {string} sqlPreview SQL 文件预览文本。
   * @returns {readonly string[]} 风险操作标签。
   */
  private detectRiskLabels(sqlPreview: string): readonly string[] {
    const riskPatterns: ReadonlyArray<readonly [RegExp, string]> = [
      [/\bDROP\s+(?:TABLE|DATABASE|SCHEMA|COLUMN)\b/i, "预览中包含删除结构操作"],
      [/\bTRUNCATE\s+(?:TABLE\s+)?/i, "预览中包含清空表操作"],
      [/\bDELETE\s+FROM\b/i, "预览中包含删除数据操作"],
      [/\bALTER\s+TABLE\b/i, "预览中包含修改表结构操作"],
    ];

    return riskPatterns.filter(([pattern]) => pattern.test(sqlPreview)).map(([, label]) => label);
  }
}
