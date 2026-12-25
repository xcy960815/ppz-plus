import type { ConnectionConfig } from "../../domain/connections/ConnectionConfig";
import {
  buildWebviewCspMeta,
  createWebviewNonce,
  escapeHtml,
  serializeScriptValue,
} from "../shared/WebviewHtml";

/**
 * 描述连接表单的打开模式。
 */
export type ConnectionFormMode = "create" | "edit" | "details";

/**
 * 描述连接表单打开时的上下文。
 */
export interface ConnectionFormContext {
  readonly mode: ConnectionFormMode;
  readonly initialConnection?: ConnectionConfig;
}

/**
 * 连接表单 Webview 页面样式。
 */
const CONNECTION_FORM_STYLES = `
		:root {
			color-scheme: light dark;
		}
		body {
			--border1-18: 1px solid var(--vscode-panel-border);
			--border-focus: 1px solid var(--vscode-focusBorder);
			--border-radius: .25rem;
			margin: 0;
			padding: 0;
			font-family: var(--vscode-font-family);
			background: var(--vscode-editor-background);
			color: var(--vscode-editor-foreground);
			line-height: 1;
		}
		.flex-container {
			width: 100%;
			height: 100vh;
			display: flex;
			align-items: center;
			justify-content: center;
			flex-direction: column;
		}
		.form-container {
			width: 100%;
		}
		.forms {
			width: 100%;
		}
		.form {
			max-width: 666px;
			margin: 0 auto;
		}
		.public.form {
			padding-bottom: 1.16em;
			border-bottom: var(--border1-18);
			margin-bottom: 1.36em;
		}
		.form > .label,
		.form > label {
			display: inline-flex;
			align-items: center;
			line-height: 2em;
			min-width: 22em;
			margin: .8em 1.5em;
		}
		.form > label > span:first-child,
		.form > .label > span:first-child {
			display: block;
			min-width: 5em;
			text-align: right;
		}
		input[type="text"],
		input[type="password"],
		input[type="number"],
		input[type="url"] {
			display: block;
			flex: 1;
			margin-left: 1em;
			box-sizing: border-box;
			height: 2em;
			border: 1px solid var(--vscode-input-border);
			border-radius: 2px;
			background: var(--vscode-input-background);
			color: var(--vscode-input-foreground);
			padding: 0 .6em;
			font: inherit;
			outline: none;
		}
		input:focus {
			border: 1px solid var(--vscode-focusBorder);
		}
		.ppz-radio-group {
			display: flex;
			flex: 1;
			margin-left: 1em;
			align-items: center;
			gap: .8em;
			white-space: nowrap;
		}
		.ppz-radio-group label {
			display: flex;
			align-items: center;
			gap: .28em;
		}
		.conn-type {
			position: relative;
		}
		.conn-type .url-mode-hint {
			position: absolute;
			top: 50%;
			left: 80%;
			right: -100%;
			display: inline-flex;
			align-items: center;
			gap: .36em;
			height: 2em;
			transform: translateY(-50%);
			font-size: .9em;
			opacity: .9;
			line-height: 1;
			color: var(--vscode-descriptionForeground);
			white-space: nowrap;
		}
		.url-mode-hint a {
			display: inline-flex;
			align-items: center;
			line-height: 1;
			cursor: pointer;
		}
		.unsupported-option {
			opacity: .6;
		}
		.url-field {
			display: none;
		}
		.sqlite3-file-field {
			display: none;
		}
		.sqlite3-file-field input {
			min-width: 0;
		}
		.sqlite3-file-field button {
			margin-left: .8em;
			flex: 0 0 auto;
		}
		.form > .label.long-txt,
		.form > label.long-txt {
			width: 36em;
		}
		button {
			outline: none;
			border: none;
			background: var(--vscode-button-background);
			color: var(--vscode-button-foreground);
			border-radius: 1px;
			font-size: .95em;
			display: inline-block;
			height: 2em;
			min-width: 6em;
			padding: 0 1em;
			cursor: pointer;
		}
		button:not([disabled]):hover {
			background: var(--vscode-button-hoverBackground);
		}
		.form-btns {
			margin-top: 3.8em;
			text-align: center;
		}
		.form-btns button:not(:first-child) {
			margin-left: 1.2em;
		}
		.error {
			min-height: 20px;
			margin-top: 1em;
			text-align: center;
			color: var(--vscode-errorForeground);
		}
		.tttips {
			position: fixed;
			right: 1em;
			bottom: .5em;
			opacity: .9;
			font-size: .8em;
			line-height: 1.5;
			color: var(--vscode-descriptionForeground);
		}
		a {
			color: var(--vscode-textLink-foreground);
			text-decoration: none;
		}
		@media (max-width: 760px) {
			.flex-container {
				height: auto;
				min-height: 100vh;
				padding: 24px 0;
			}
			.form > .label,
			.form > label,
			.form > .label.long-txt,
			.form > label.long-txt {
				display: flex;
				width: auto;
				min-width: 0;
				margin: .8em 1em;
			}
			.conn-type .url-mode-hint {
				position: static;
				height: auto;
				margin-left: 1em;
				transform: none;
				line-height: 1.4;
				white-space: normal;
			}
			.tttips {
				position: static;
				margin: 2em 1em 0;
				text-align: right;
			}
		}
`;

/**
 * 构建连接表单 Webview 内联脚本。
 *
 * @param {string} initialConnection 已转义的初始连接配置 JSON 字面量。
 * @param {string} readOnlyForm 已转义的只读状态 JSON 字面量。
 * @returns {string} 可嵌入 script 标签的客户端逻辑。
 */
function buildConnectionFormScript(initialConnection: string, readOnlyForm: string): string {
  return `
		const vscode = acquireVsCodeApi();
		const initialConnection = ${initialConnection};
		const readOnlyForm = ${readOnlyForm};

		function selectedEngine() {
			return document.querySelector('input[name="engine"]:checked').value;
		}

		function selectedMode() {
			return document.querySelector('input[name="mode"]:checked').value;
		}

		function syncEngine() {
			const engine = selectedEngine();
			const port = document.getElementById('port');
			const username = document.getElementById('username');
			const database = document.getElementById('database');
			const url = document.getElementById('url');
			const isSqlite3 = engine === 'sqlite3';
			const defaults = connectionDefaults(engine);

			document.getElementById('modeRow').style.display = isSqlite3 ? 'none' : 'inline-flex';

			if (isSqlite3) {
				syncMode();
				document.getElementById('error').textContent = '';
				return;
			}

			if (isKnownDefaultPort(port.value)) {
				port.value = defaults.port;
			}
			if (isKnownDefaultUsername(username.value)) {
				username.value = defaults.username;
			}
			if (!database.value || isKnownDefaultDatabase(database.value)) {
				database.value = defaults.database;
			}
			if (isKnownDefaultUrl(url.value)) {
				url.value = defaults.url;
			}
			syncMode();
			document.getElementById('error').textContent = '';
		}

		function syncMode() {
			const mode = selectedMode();
			const engine = selectedEngine();
			const isSqlite3 = engine === 'sqlite3';
			document.getElementById('modeRow').style.display = isSqlite3 ? 'none' : 'inline-flex';
			document.querySelectorAll('.parameter-field').forEach((field) => {
				field.style.display = !isSqlite3 && mode === 'parameters' ? 'inline-flex' : 'none';
			});
			document.querySelectorAll('.mssql-option').forEach((field) => {
				field.style.display = !isSqlite3 && mode === 'parameters' && engine === 'mssql' ? 'inline-flex' : 'none';
			});
			document.querySelectorAll('.cockroachdb-option').forEach((field) => {
				field.style.display = !isSqlite3 && mode === 'parameters' && engine === 'cockroachdb' ? 'inline-flex' : 'none';
			});
			document.getElementById('urlField').style.display = !isSqlite3 && mode === 'url' ? 'inline-flex' : 'none';
			document.getElementById('sqlite3FileField').style.display = isSqlite3 ? 'inline-flex' : 'none';
			document.getElementById('error').textContent = '';
		}

		function connectionDefaults(engine) {
			const defaults = {
				mysql: {
					port: '3306',
					username: 'root',
					database: '',
					url: 'mysql://root:password@127.0.0.1:3306/mysql'
				},
				postgresql: {
					port: '5432',
					username: 'postgres',
					database: 'postgres',
					url: 'postgresql://postgres:password@127.0.0.1:5432/postgres'
				},
				mssql: {
					port: '1433',
					username: 'sa',
					database: 'master',
					url: 'mssql://sa:password@127.0.0.1:1433/master'
				},
				cockroachdb: {
					port: '26257',
					username: 'root',
					database: 'defaultdb',
					url: 'postgresql://root:password@127.0.0.1:26257/defaultdb'
				},
				mariadb: {
					port: '3306',
					username: 'root',
					database: '',
					url: 'mysql://root:password@127.0.0.1:3306/mysql'
				}
			};
			return defaults[engine] ?? defaults.mysql;
		}

		function isKnownDefaultPort(value) {
			return ['', '3306', '5432', '1433', '26257'].includes(value);
		}

		function isKnownDefaultUsername(value) {
			return ['', 'root', 'postgres', 'sa'].includes(value);
		}

		function isKnownDefaultDatabase(value) {
			return ['mysql', 'postgres', 'master', 'defaultdb'].includes(value);
		}

		function isKnownDefaultUrl(value) {
			return [
				'mysql://root:password@127.0.0.1:3306/mysql',
				'postgresql://postgres:password@127.0.0.1:5432/postgres',
				'mssql://sa:password@127.0.0.1:1433/master',
				'postgresql://root:password@127.0.0.1:26257/defaultdb'
			].includes(value);
		}

		function selectUrlMode() {
			document.querySelector('input[name="mode"][value="url"]').checked = true;
			syncMode();
		}

		function selectSqlite3File() {
			vscode.postMessage({ type: 'selectSqlite3File' });
		}

		function setRadioValue(name, value) {
			const input = document.querySelector('input[name="' + name + '"][value="' + value + '"]');
			if (input) {
				input.checked = true;
			}
		}

		function setValue(id, value) {
			document.getElementById(id).value = value ?? '';
		}

		function setChecked(id, value) {
			document.getElementById(id).checked = Boolean(value);
		}

		function hydrateInitialConnection() {
			if (!initialConnection) {
				syncEngine();
				syncMode();
				syncReadOnlyState();
				return;
			}

			setValue('name', initialConnection.name);
			setRadioValue('engine', initialConnection.engine);
			syncEngine();

			if (initialConnection.mode === 'file') {
				setValue('dbPath', initialConnection.dbPath);
				syncMode();
				syncReadOnlyState();
				return;
			}

			setRadioValue('mode', initialConnection.mode);
			if (initialConnection.mode === 'url') {
				setValue('url', initialConnection.url);
				syncMode();
				syncReadOnlyState();
				return;
			}

			setValue('host', initialConnection.host);
			setValue('port', String(initialConnection.port ?? ''));
			setValue('username', initialConnection.username);
			setValue('password', initialConnection.password);
			setValue('database', initialConnection.database);
			setChecked('encrypt', initialConnection.encrypt ?? true);
			setChecked('trustServerCertificate', initialConnection.trustServerCertificate);
			setChecked('ssl', initialConnection.ssl ?? true);
			syncMode();
			syncReadOnlyState();
		}

		function syncReadOnlyState() {
			if (!readOnlyForm) {
				return;
			}

			document.querySelectorAll('input, button').forEach((control) => {
				control.disabled = true;
			});
			document.getElementById('selectUrlModeLink')?.removeAttribute('href');
			document.getElementById('selectUrlModeLink')?.style.setProperty('pointer-events', 'none');
		}

		function readValue(id) {
			return document.getElementById(id).value;
		}

		function validate(payload) {
			if (!payload.name.trim()) {
				return '请输入连接名称。';
			}
			if (payload.engine === 'sqlite3') {
				return payload.dbPath.trim() ? '' : '请选择 SQLite3 数据库文件。';
			}
			if (payload.mode === 'url') {
				if (payload.engine === 'postgresql' || payload.engine === 'cockroachdb') {
					const url = payload.url.trim();
					if (!url.startsWith('postgresql://') && !url.startsWith('postgres://')) {
						return 'URL 必须以 postgresql:// 或 postgres:// 开头。';
					}
					return '';
				}
				if (payload.engine === 'mssql') {
					return payload.url.trim().startsWith('mssql://') ? '' : 'URL 必须以 mssql:// 开头。';
				}
				if (!payload.url.trim().startsWith('mysql://')) {
					return 'URL 必须以 mysql:// 开头。';
				}
				return '';
			}
			if (!payload.host.trim()) {
				return '请输入 host。';
			}
			if (!Number.isInteger(Number(payload.port)) || Number(payload.port) <= 0) {
				return 'port 必须是正整数。';
			}
			if (!payload.username.trim()) {
				return '请输入 user。';
			}
			return '';
		}

		function submitForm(type) {
			const payload = {
				engine: selectedEngine(),
				name: readValue('name'),
				mode: selectedMode(),
				host: readValue('host'),
				port: readValue('port'),
				username: readValue('username'),
				password: readValue('password'),
				database: readValue('database'),
				url: readValue('url'),
				dbPath: readValue('dbPath'),
				encrypt: document.getElementById('encrypt').checked,
				trustServerCertificate: document.getElementById('trustServerCertificate').checked,
				ssl: document.getElementById('ssl').checked
			};
			const error = validate(payload);
			document.getElementById('error').textContent = error;
			if (error) {
				return;
			}
			vscode.postMessage({ type, payload });
		}

		window.addEventListener('message', (event) => {
			const message = event.data;
			if (message.type !== 'sqlite3FileSelected') {
				return;
			}

			document.getElementById('dbPath').value = message.dbPath;
			const nameInput = document.getElementById('name');
			if (nameInput.value === '未命名连接' && message.suggestedName) {
				nameInput.value = message.suggestedName;
			}
			document.getElementById('error').textContent = '';
		});

		document.querySelectorAll('input[name="engine"]').forEach((input) => {
			input.addEventListener('change', () => syncEngine());
		});
		document.querySelectorAll('input[name="mode"]').forEach((input) => {
			input.addEventListener('change', () => syncMode());
		});
		document.getElementById('selectUrlModeLink')?.addEventListener('click', () => selectUrlMode());
		document.getElementById('selectSqlite3FileButton')?.addEventListener('click', () => selectSqlite3File());
		document.querySelectorAll('button[data-submit]').forEach((button) => {
			button.addEventListener('click', () => submitForm(button.getAttribute('data-submit')));
		});

		hydrateInitialConnection();`;
}

/**
 * 渲染数据库连接创建 / 编辑 / 详情表单 Webview HTML。
 *
 * @param {string} cspSource Webview 资源来源，用于构建 CSP。
 * @param {ConnectionFormContext} context 连接表单打开时的上下文。
 * @returns {string} 可渲染到 Webview 的完整 HTML 文档。
 */
export function renderConnectionFormHtml(
  cspSource: string,
  context: ConnectionFormContext,
): string {
  const nonce = createWebviewNonce();
  const cspMeta = buildWebviewCspMeta(cspSource, nonce);
  const isEditing = context.mode === "edit";
  const isReadOnly = context.mode === "details";
  const pageTitle = isReadOnly ? "连接详情" : isEditing ? "编辑连接" : "创建连接";
  const formButtonsStyle = isReadOnly ? ' style="display: none;"' : "";
  const initialConnection = serializeScriptValue(context.initialConnection ?? null);
  const readOnlyForm = serializeScriptValue(isReadOnly);

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
	<meta charset="UTF-8" />
	${cspMeta}
	<meta name="viewport" content="width=device-width, initial-scale=1.0" />
	<title>${escapeHtml(pageTitle)}</title>
	<style>${CONNECTION_FORM_STYLES}</style>
</head>
<body>
	<div id="vue-app" class="flex-container">
		<div class="form-container">
			<div class="forms">
				<div class="public form">
					<label>
						<span>name</span>
						<input id="name" type="text" value="未命名连接" autocomplete="off" />
					</label>
					<div class="label">
						<span>连接类型</span>
						<div class="ppz-radio-group">
							<label><input name="engine" type="radio" value="mysql" checked /> MySQL</label>
							<label><input name="engine" type="radio" value="mssql" /> SQL Server</label>
							<label><input name="engine" type="radio" value="postgresql" /> PostgreSQL</label>
							<label><input name="engine" type="radio" value="sqlite3" /> SQLite3</label>
							<label><input name="engine" type="radio" value="cockroachdb" /> CockroachDB</label>
							<label><input name="engine" type="radio" value="mariadb" /> MariaDB</label>
						</div>
					</div>
					<br>
					<div id="modeRow" class="label conn-type">
						<span>连接方式</span>
						<div class="ppz-radio-group">
							<label>
								<input name="mode" type="radio" value="parameters" checked />
								字段
							</label>
							<label>
								<input name="mode" type="radio" value="url" />
								URL
							</label>
						</div>
						<span class="url-mode-hint">
							<span>如果下面没有你需要的字段，可以尝试</span>
							<a id="selectUrlModeLink" class="link-button">使用 URL 连接方式</a>
						</span>
					</div>
				</div>
				<div class="private form">
					<label class="parameter-field">
						<span>host</span>
						<input id="host" type="text" value="127.0.0.1" autocomplete="off" />
					</label>
					<label class="parameter-field">
						<span>port</span>
						<input id="port" type="number" min="1" value="3306" autocomplete="off" />
					</label>
					<label class="parameter-field">
						<span>user</span>
						<input id="username" type="text" value="root" autocomplete="off" />
					</label>
					<label class="parameter-field">
						<span>password</span>
						<input id="password" type="password" autocomplete="new-password" />
					</label>
					<label class="parameter-field">
						<span>database</span>
						<input id="database" type="text" autocomplete="off" />
					</label>
					<label class="parameter-field mssql-option">
						<span>encrypt</span>
						<input id="encrypt" type="checkbox" checked />
					</label>
					<label class="parameter-field mssql-option">
						<span>trust cert</span>
						<input id="trustServerCertificate" type="checkbox" />
					</label>
					<label class="parameter-field cockroachdb-option">
						<span>ssl</span>
						<input id="ssl" type="checkbox" checked />
					</label>
					<label id="urlField" class="long-txt url-field">
						<span>URL</span>
						<input id="url" type="url" value="mysql://root:password@127.0.0.1:3306/mysql" autocomplete="off" />
					</label>
					<label id="sqlite3FileField" class="long-txt sqlite3-file-field">
						<span>database file</span>
						<input id="dbPath" type="text" readonly autocomplete="off" />
						<button type="button" id="selectSqlite3FileButton">选择文件</button>
					</label>
				</div>
			</div>
		</div>
		<div id="error" class="error"></div>
		<div class="form-btns"${formButtonsStyle}>
			<button id="saveAndTestButton" data-submit="saveAndTest">${isEditing ? "更新并连接" : "保存并连接"}</button>
			<button id="saveButton" data-submit="save">${isEditing ? "更新" : "保存"}</button>
		</div>
	</div>

	<div class="tttips">
		* 新增的 SQL Server、CockroachDB、MariaDB 当前先保存连接配置，驱动能力按路线图继续接入
	</div>

	<script nonce="${nonce}">${buildConnectionFormScript(initialConnection, readOnlyForm)}
	</script>
</body>
</html>`;
}
