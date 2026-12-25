/**
 * 表数据 Webview 的简单状态页（加载 / 错误 / 恢复失败）共享样式。
 */
export const TABLE_DATA_STATUS_PAGE_STYLES = `
		body {
			font-family: var(--vscode-font-family);
			background: var(--vscode-editor-background);
			color: var(--vscode-editor-foreground);
			padding: 24px;
		}
		.error {
			color: var(--vscode-errorForeground);
		}
		button {
			margin-top: 16px;
			padding: 6px 12px;
		}
`;

/**
 * 表数据 Webview 主页面样式。
 */
export const TABLE_DATA_PAGE_STYLES = `
		:root {
			color-scheme: light dark;
		}
		body {
			--padding-h: .88em;
			--color0: 0, 0, 0;
			--color1: 255, 255, 255;
			margin: 0;
			padding: 0;
			font-family: var(--vscode-font-family);
			font-size: var(--vscode-font-size);
			background: var(--vscode-editor-background);
			color: var(--vscode-editor-foreground);
			line-height: 1;
		}
		header nav {
			padding: .38em var(--padding-h);
			color: var(--vscode-descriptionForeground);
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		header nav span {
			font-size: .9em;
		}
		header nav svg {
			margin: 0 .3em;
			opacity: .72;
		}
		header nav .active {
			color: var(--vscode-editor-foreground);
		}
		.operations {
			box-sizing: border-box;
			display: flex;
			justify-content: space-between;
			align-items: center;
			height: 2em;
			padding: 0 var(--padding-h);
			background: var(--vscode-button-background);
			color: var(--vscode-button-foreground);
			white-space: nowrap;
		}
		.btns,
		.pagination,
		.dialog-actions {
			display: flex;
			align-items: center;
		}
		.btns {
			flex: 0 0 auto;
		}
		.pagination {
			flex: 0 0 auto;
			font-size: .86em;
		}
		button {
			font: inherit;
			cursor: pointer;
		}
		.operations button {
			box-sizing: border-box;
			min-width: auto;
			height: 2em;
			border: 0;
			border-radius: 1px;
			background: transparent;
			color: inherit;
			padding: 0 .5em;
			line-height: 2;
			text-align: center;
		}
		.operations .btns > .icon-btn {
			padding: 0 .58em;
		}
		.operations button:hover:not(:disabled),
		.operations button:focus-visible {
			background: var(--vscode-button-hoverBackground);
			outline: none;
		}
		.operations button:disabled {
			opacity: .38;
			cursor: default;
		}
		.pagination .txt {
			font-size: .8em;
			margin: 0 .2em;
		}
		.pagination button {
			padding: 0 .28em;
		}
		.pagination button.big svg {
			transform: scale(1.3);
		}
		.pagination .page-input {
			box-sizing: border-box;
			width: 2.2em;
			height: 1.3em;
			border: 0;
			border-radius: 4px;
			background: rgba(var(--color1), .1);
			color: inherit;
			padding: 0 .16em;
			text-align: center;
		}
		.pagination .page-size {
			margin: 0 .3em;
		}
		.icon {
			width: 1em;
			height: 1em;
			vertical-align: -0.15em;
			fill: currentColor;
			overflow: hidden;
		}
		.icon-sprite {
			position: absolute;
			width: 0;
			height: 0;
			overflow: hidden;
		}
		.table-wrapper {
			height: calc(100vh - 3.76rem);
			overflow: auto;
		}
		table.pne {
			min-width: 100%;
			border-collapse: collapse;
			border-spacing: 0;
		}
		.pne thead {
			background: rgba(var(--color0), .68);
		}
		.pne th,
		.pne td {
			box-sizing: border-box;
			max-width: 16em;
			height: 2em;
			padding: 0 .5em;
			border: 0;
			line-height: 2em;
			text-align: left;
			white-space: nowrap;
			overflow: hidden;
			text-overflow: ellipsis;
		}
		.pne thead th {
			position: sticky;
			top: 0;
			background: rgba(var(--color1), .08);
			color: var(--vscode-editor-foreground);
			z-index: 1;
		}
		.pne tr > *:first-child {
			padding-left: 1em;
		}
		.pne tbody tr:nth-child(even) {
			background: rgba(var(--color1), .06);
		}
		.pne tbody tr:hover {
			background: rgba(var(--color1), .1);
		}
		.pne tr.highlight {
			background: rgba(var(--color1), .1) !important;
		}
		.pne th.highlight,
		.pne td.highlight {
			background: rgba(var(--color1), .1);
		}
		.sort-field {
			display: flex;
			align-items: center;
			min-width: 0;
			cursor: pointer;
		}
		.sort-field span:first-child {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		.sort-icons {
			position: relative;
			display: inline-block;
			flex: 0 0 auto;
			width: .73em;
			height: .86em;
			margin-left: .5em;
			cursor: pointer;
		}
		.sort-icon {
			display: block;
			position: absolute;
			left: .08em;
			width: 0;
			height: 0;
			opacity: .5;
			border-left: .24em solid transparent;
			border-right: .24em solid transparent;
		}
		.sort-icon.selected {
			opacity: 1;
		}
		.sort-icon.up {
			top: .06em;
			border-bottom: .32em solid currentColor;
		}
		.sort-icon.down {
			bottom: .06em;
			border-top: .32em solid currentColor;
		}
		.pne td {
			cursor: cell;
			outline: none;
		}
		.pne td:hover {
			background: rgba(var(--color1), .1);
		}
		.pne td:focus {
			white-space: initial;
		}
		.empty-cell {
			text-align: center;
			color: var(--vscode-descriptionForeground);
		}
		.empty-header {
			color: var(--vscode-descriptionForeground);
		}
		.dialog-mask {
			display: none;
			position: fixed;
			inset: 0;
			z-index: 10;
			align-items: center;
			justify-content: center;
			background: rgba(var(--color0), .5);
		}
		body[data-dialog="search"] #searchDialog,
		body[data-dialog="fields"] #fieldsDialog,
		body[data-dialog="sql"] #sqlDialog {
			display: flex;
		}
		.dialog {
			box-sizing: border-box;
			width: min(38em, calc(100vw - 2rem));
			max-height: calc(100vh - 2rem);
			overflow: auto;
			border: 1px solid rgba(var(--color1), .08);
			border-radius: .8em;
			background: rgba(var(--color0), .95);
			color: var(--vscode-editor-foreground);
			box-shadow: 0 .5rem 1.5rem rgba(0, 0, 0, .28);
		}
		.dialog-title {
			padding: .9em 1.8em .7em;
			border-bottom: 1px solid rgba(var(--color1), .18);
			font-size: .95em;
			font-weight: bold;
			opacity: .9;
			text-align: center;
		}
		.dialog-body {
			min-height: 13em;
			padding: .8em 1.8em;
		}
		.dialog-body label {
			display: block;
			margin-bottom: .62rem;
		}
		.dialog-body input:not([type="checkbox"]):not([type="radio"]),
		.dialog-body select {
			box-sizing: border-box;
			width: 100%;
			min-height: 1.9rem;
			margin-top: .28rem;
			border: 1px solid var(--vscode-input-border, transparent);
			background: var(--vscode-input-background);
			color: var(--vscode-input-foreground);
			padding: .28rem .45rem;
		}
		.search-dialog .dialog-body {
			min-height: 15em;
			padding: 1.8em;
		}
		.search-condition-list {
			display: grid;
			gap: 1.2em;
		}
		.search-condition-row {
			display: flex;
			align-items: center;
		}
		.search-condition-row select,
		.search-condition-row input,
		.search-keyword input {
			height: 2em;
			color: inherit;
			text-align: center;
			border: 1px solid rgba(var(--color1), .3);
			border-radius: 1em;
			background-color: transparent;
			appearance: none;
			outline: none;
		}
		.search-condition-row select:focus,
		.search-condition-row input:focus,
		.search-keyword input:focus {
			border-color: var(--vscode-focusBorder);
		}
		.search-condition-row select option {
			color: initial;
		}
		.search-condition-row > .condition-column {
			width: 12.31em;
			margin-right: 1em;
		}
		.search-condition-row > .condition-operator {
			width: 3.8em;
			margin-right: 1em;
		}
		.search-condition-row > .condition-value,
		.search-condition-row > .input-array {
			width: 12em;
			flex: 1;
			margin-right: .5em;
		}
		.input-array-item {
			display: flex;
			margin-bottom: .8em;
		}
		.input-array-item input {
			flex: 1;
			margin-right: .5em;
		}
		.search-condition-row button,
		.add-condition-button,
		.add-array-item {
			min-width: 2rem;
			border: 0;
			border-radius: 1em;
			background: transparent;
			color: inherit;
			opacity: .5;
			padding: .28rem .55rem;
			transition: all .1s ease;
		}
		.search-condition-row button:hover:not(:disabled),
		.add-condition-button:hover:not(:disabled),
		.add-array-item:hover:not(:disabled) {
			background: rgba(var(--color1), .1);
			opacity: 1;
		}
		.add-condition-button {
			display: block;
			margin: 1.2em auto 0;
		}
		.search-condition-row[data-null-operator="true"] .condition-value {
			visibility: hidden;
		}
		.search-keyword {
			margin-top: 1.4em;
			opacity: .82;
		}
		.search-keyword label {
			display: grid;
			gap: .45em;
			margin: 0;
		}
		.column-grid {
			display: flex;
			flex-wrap: wrap;
			padding: .7em .6em 0 .2em;
		}
		.field-dialog .dialog-body {
			padding: 1.5em .6em .6em 2em;
		}
		.column-toggle {
			display: flex;
			align-items: center;
			gap: .38rem;
			min-width: 0;
			margin-right: 2em;
			margin-bottom: 1em;
		}
		.column-toggle input {
			width: auto;
			min-height: auto;
			margin: 0;
		}
		.column-toggle span {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		.dialog-actions {
			justify-content: center;
			gap: .6em;
			padding: .8em 1.8em 1em;
			border-top: 1px solid rgba(var(--color1), .18);
		}
		.dialog-actions button {
			min-width: 6em;
			height: 2em;
			border: 0;
			border-radius: 1px;
			background: var(--vscode-button-background);
			color: var(--vscode-button-foreground);
			padding: 0 1em;
		}
		.dialog-actions button.secondary {
			background: var(--vscode-button-background);
			color: var(--vscode-button-foreground);
		}
		pre.sql-view {
			max-height: 18rem;
			margin: 0;
			flex: 1;
			overflow: auto;
			white-space: pre-wrap;
			font-family: var(--vscode-editor-font-family, var(--vscode-font-family));
			font-size: .9em;
		}
		.sql-dialog .dialog-body {
			display: flex;
			flex-direction: column;
			padding: 1em 2em;
			line-height: 2;
		}
		.sql-pagination-options {
			display: flex;
			gap: 1rem;
			margin-top: .85rem;
		}
		.dialog-body .sql-pagination-options label {
			display: inline-flex;
			align-items: center;
			gap: .32rem;
			margin: 0;
		}
		.dialog-body .sql-pagination-options input {
			width: auto;
			min-height: auto;
			margin: 0;
		}
		@media (max-width: 900px) {
			.search-condition-row {
				align-items: stretch;
				flex-direction: column;
				gap: .7em;
			}
			.search-condition-row > .condition-column,
			.search-condition-row > .condition-operator,
			.search-condition-row > .condition-value,
			.search-condition-row > .input-array {
				width: 100%;
				margin-right: 0;
			}
			.search-condition-row[data-null-operator="true"] .condition-value,
			.search-condition-row[data-null-operator="true"] .input-array {
				display: none;
			}
		}
`;
