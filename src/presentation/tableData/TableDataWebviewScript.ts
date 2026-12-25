/**
 * 描述构建表数据页内联交互脚本所需的已序列化运行时数据。
 */
export interface TableDataScriptParams {
  readonly serializedState: string;
  readonly paginatedSql: string;
  readonly sqlWithoutPagination: string;
  readonly filterColumnNames: string;
  readonly filterConditions: string;
  readonly isReadOnly: boolean;
  readonly hasPrimaryKey: boolean;
  readonly totalRowCount: number;
}

/**
 * 构建表数据 Webview 页面内联脚本的状态与交互函数部分。
 *
 * 说明：`dataActionHandlers` 委托表保留在 `TableDataWebviewMarkup.ts` 的
 * script 标签中，以便静态安全测试核对所有 `data-action` 绑定。
 *
 * @param {TableDataScriptParams} params 已序列化的页面初始数据。
 * @returns {string} 表数据页客户端逻辑脚本片段。
 */
export function buildTableDataScriptBody(params: TableDataScriptParams): string {
  return `
		const vscode = acquireVsCodeApi();
		const initialState = ${params.serializedState};
		let currentState = { ...initialState };
		const paginatedSql = ${params.paginatedSql};
		const sqlWithoutPagination = ${params.sqlWithoutPagination};
		const filterColumnNames = ${params.filterColumnNames};
		let filterConditions = ${params.filterConditions};
		const isReadOnly = ${params.isReadOnly ? "true" : "false"};
		const hasPrimaryKey = ${params.hasPrimaryKey ? "true" : "false"};
		const totalRowCount = ${params.totalRowCount};
		let focusedRowIndex = undefined;
		const editing = {};
		vscode.setState(currentState);
		function persistState(nextState) {
			currentState = {
				...currentState,
				...nextState
			};
			vscode.setState(currentState);
		}
		function postAction(type) {
			if ((type === 'refresh' || type === 'deleteRow') && hasPendingEdits()) {
				warnPendingEdits();
				return;
			}
			vscode.postMessage({ type });
		}
		function hasPendingEdits() {
			return Object.keys(editing).length > 0;
		}
		function warnPendingEdits() {
			window.alert('请先保存或撤销修改');
		}
		function getPageCount(pageSize) {
			return Math.max(1, Math.ceil(totalRowCount / pageSize));
		}
		function normalizePageSize() {
			const input = document.getElementById('pageSizeInput');
			const parsedSize = Number.parseInt(input.value, 10);
			if (!Number.isFinite(parsedSize) || parsedSize <= 0) {
				input.value = String(currentState.pageSize);
				return currentState.pageSize;
			}
			return parsedSize;
		}
		function normalizePageIndex(pageSize) {
			const input = document.getElementById('pageIndexInput');
			const parsedIndex = Number.parseInt(input.value, 10);
			const pageCount = getPageCount(pageSize);
			if (!Number.isFinite(parsedIndex) || parsedIndex <= 0) {
				input.value = '1';
				return 1;
			}
			if (parsedIndex >= pageCount) {
				input.value = String(pageCount);
				return pageCount;
			}
			return parsedIndex;
		}
		function applyPagination() {
			if (hasPendingEdits()) {
				warnPendingEdits();
				return;
			}
			const pageSize = normalizePageSize();
			requestPage(normalizePageIndex(pageSize), pageSize);
		}
		function goToPage(pageNumber) {
			if (hasPendingEdits()) {
				warnPendingEdits();
				return;
			}
			const pageSize = normalizePageSize();
			const pageCount = getPageCount(pageSize);
			const normalizedPageNumber = Math.min(Math.max(1, pageNumber), pageCount);
			requestPage(normalizedPageNumber, pageSize);
		}
		function requestPage(pageNumber, pageSize) {
			const nextPageIndex = Math.max(0, pageNumber - 1);
			document.getElementById('pageIndexInput').value = String(pageNumber);
			persistState({
				pageIndex: nextPageIndex,
				pageSize
			});
			vscode.postMessage({
				type: 'goToPage',
				pageIndex: nextPageIndex,
				pageSize
			});
		}
		function sortByColumn(columnName) {
			let sortColumnName = columnName;
			let sortDirection = 'asc';
			if (currentState.sortColumnName === columnName) {
				if (currentState.sortDirection === 'asc') {
					sortDirection = 'desc';
				} else {
					sortColumnName = '';
					sortDirection = 'asc';
				}
			}
			persistState({
				sortColumnName,
				sortDirection,
				pageIndex: 0
			});
			vscode.postMessage({
				type: 'applyQueryOptions',
				filterKeyword: currentState.filterKeyword,
				filterConditions: currentState.filterConditions || [],
				sortColumnName,
				sortDirection
			});
		}
		function showDialog(dialogName) {
			document.body.dataset.dialog = dialogName;
			if (dialogName === 'search') {
				renderFilterConditions();
			}
			if (dialogName === 'sql') {
				updateSqlViewer();
			}
		}
		function closeDialog() {
			document.body.removeAttribute('data-dialog');
		}
		function escapeClientHtml(value) {
			return String(value)
				.replaceAll('&', '&amp;')
				.replaceAll('<', '&lt;')
				.replaceAll('>', '&gt;')
				.replaceAll('"', '&quot;')
				.replaceAll("'", '&#39;');
		}
		function isNullFilterOperator(operator) {
			return operator === 'null' || operator === 'not null';
		}
		function getConditionInputValue(condition) {
			if (Array.isArray(condition.value)) {
				return condition.value;
			}
			return condition.value || '';
		}
		function isArrayFilterOperator(operator) {
			return operator === 'in' || operator === 'not in';
		}
		function renderConditionValueControl(condition) {
			if (isNullFilterOperator(condition.operator)) {
				return '<div class="condition-value filler"></div>';
			}
			if (!isArrayFilterOperator(condition.operator)) {
				return '<input class="condition-value" aria-label="条件值" value="' +
					escapeClientHtml(getConditionInputValue(condition)) + '" />';
			}
			const values = Array.isArray(condition.value) && condition.value.length > 0
				? condition.value
				: [''];
			const items = values.map((value) => [
				'<div class="input-array-item">',
				'<input class="condition-array-value" aria-label="条件值" value="' + escapeClientHtml(value) + '" />',
				'<button type="button" class="condition-array-remove" title="删除">×</button>',
				'</div>'
			].join('')).join('');
			return [
				'<div class="input-array">',
				items,
				'<button type="button" class="add-array-item" title="新增">+</button>',
				'</div>'
			].join('');
		}
		function renderFilterConditions() {
			const container = document.getElementById('filterConditions');
			if (!container) {
				return;
			}
			const operators = ['=', '!=', '>', '>=', '<', '<=', 'like', 'in', 'not in', 'null', 'not null'];
			container.innerHTML = filterConditions.map((condition, index) => {
				const normalizedCondition = {
					columnName: condition.columnName || filterColumnNames[0] || '',
					operator: operators.includes(condition.operator) ? condition.operator : '=',
					value: condition.value
				};
				const columnOptions = filterColumnNames.map((columnName) =>
					'<option value="' + escapeClientHtml(columnName) + '"' +
					(normalizedCondition.columnName === columnName ? ' selected' : '') +
					'>' + escapeClientHtml(columnName) + '</option>'
				).join('');
				const operatorOptions = operators.map((operator) =>
					'<option value="' + escapeClientHtml(operator) + '"' +
					(normalizedCondition.operator === operator ? ' selected' : '') +
					'>' + escapeClientHtml(operator) + '</option>'
				).join('');
				const isNullOperator = isNullFilterOperator(normalizedCondition.operator);
				return [
					'<div class="search-condition-row" data-null-operator="' + String(isNullOperator) + '">',
					'<select class="condition-column" aria-label="条件字段">' + columnOptions + '</select>',
					'<select class="condition-operator" aria-label="条件运算符">' + operatorOptions + '</select>',
					renderConditionValueControl(normalizedCondition),
					'<button type="button" class="condition-remove" title="删除">×</button>',
					'</div>'
				].join('');
			}).join('');
			for (const [index, row] of Array.from(container.querySelectorAll('.search-condition-row')).entries()) {
				row.querySelector('.condition-column')?.addEventListener('change', () => {
					filterConditions = collectFilterConditions();
				});
				row.querySelector('.condition-value')?.addEventListener('input', () => {
					filterConditions = collectFilterConditions();
				});
				for (const input of row.querySelectorAll('.condition-array-value')) {
					input.addEventListener('input', () => {
						filterConditions = collectFilterConditions();
					});
				}
				row.querySelector('.condition-operator')?.addEventListener('change', (event) => {
					filterConditions = collectFilterConditions();
					const operator = event.target.value;
					if (operator === 'like') {
						const current = filterConditions[index];
						if (current && !current.value) {
							filterConditions[index] = { ...current, value: '%%' };
						}
					} else if (isArrayFilterOperator(operator)) {
						const current = filterConditions[index];
						if (current && !Array.isArray(current.value)) {
							filterConditions[index] = { ...current, value: [''] };
						}
					}
					renderFilterConditions();
				});
				row.querySelector('.add-array-item')?.addEventListener('click', () => {
					filterConditions = collectFilterConditions();
					const current = filterConditions[index];
					if (current) {
						const values = Array.isArray(current.value) ? [...current.value] : [];
						values.push('');
						filterConditions[index] = { ...current, value: values };
					}
					renderFilterConditions();
				});
				for (const [arrayIndex, button] of Array.from(row.querySelectorAll('.condition-array-remove')).entries()) {
					button.addEventListener('click', () => {
						filterConditions = collectFilterConditions();
						const current = filterConditions[index];
						if (current) {
							const values = Array.isArray(current.value) ? [...current.value] : [];
							values.splice(arrayIndex, 1);
							filterConditions[index] = { ...current, value: values.length > 0 ? values : [''] };
						}
						renderFilterConditions();
					});
				}
				row.querySelector('.condition-remove')?.addEventListener('click', () => {
					filterConditions = collectFilterConditions();
					filterConditions.splice(index, 1);
					renderFilterConditions();
				});
			}
		}
		function collectFilterConditions() {
			const rows = Array.from(document.querySelectorAll('#filterConditions .search-condition-row'));
			return rows.map((row) => {
				const columnName = row.querySelector('.condition-column')?.value || '';
				const operator = row.querySelector('.condition-operator')?.value || '=';
				const rawValue = row.querySelector('.condition-value')?.value || '';
				const condition = {
					columnName,
					operator
				};
				if (!isNullFilterOperator(operator)) {
					condition.value = isArrayFilterOperator(operator)
						? Array.from(row.querySelectorAll('.condition-array-value')).map((item) => item.value)
						: rawValue;
				}
				return condition;
			}).filter((condition) => condition.columnName.length > 0);
		}
		function addFilterCondition() {
			filterConditions = collectFilterConditions();
			filterConditions.push({
				columnName: filterColumnNames[0] || '',
				operator: '=',
				value: ''
			});
			renderFilterConditions();
		}
		function getCurrentSql() {
			const selectedMode = document.querySelector('input[name="sqlPaginationMode"]:checked')?.value;
			return selectedMode === 'with' ? paginatedSql : sqlWithoutPagination;
		}
		function updateSqlViewer() {
			const viewer = document.getElementById('sqlViewerContent');
			if (viewer) {
				viewer.innerText = getCurrentSql();
			}
		}
		function copyCurrentSql() {
			vscode.postMessage({
				type: 'copyCurrentSql',
				sql: getCurrentSql()
			});
		}
		function openCurrentSqlDocument() {
			vscode.postMessage({
				type: 'openCurrentSqlDocument',
				sql: getCurrentSql()
			});
		}
		function openCurrentSqlInTerminal() {
			vscode.postMessage({
				type: 'openSqlTerminal',
				sql: getCurrentSql()
			});
		}
		function editRow(rowIndex) {
			vscode.postMessage({
				type: 'editRow',
				rowIndex
			});
		}
		function deleteRow(rowIndex) {
			if (hasPendingEdits()) {
				warnPendingEdits();
				return;
			}
			vscode.postMessage({
				type: 'deleteRow',
				rowIndex
			});
		}
		function setFocusedCell(cell) {
			const row = cell.closest('tr[data-row-index]');
			if (!row) {
				return;
			}
			focusedRowIndex = Number.parseInt(row.dataset.rowIndex, 10);
			for (const item of document.querySelectorAll('.pne .highlight')) {
				item.classList.remove('highlight');
			}
			row.classList.add('highlight');
			const cellIndex = Array.from(row.children).indexOf(cell);
			for (const headerCell of document.querySelectorAll('.pne thead th')) {
				headerCell.classList.toggle(
					'highlight',
					Array.from(headerCell.parentElement.children).indexOf(headerCell) === cellIndex
				);
			}
			cell.classList.add('highlight');
			updateToolbarState();
		}
		function updateToolbarState() {
			const hasFocus = focusedRowIndex !== undefined && Number.isFinite(focusedRowIndex);
			const hasEditing = Object.keys(editing).length > 0;
			document.getElementById('copyButton').disabled = isReadOnly || !hasFocus;
			document.getElementById('deleteButton').disabled = isReadOnly || !hasPrimaryKey || !hasFocus;
			document.getElementById('saveButton').disabled = isReadOnly || !hasPrimaryKey || !hasEditing;
			document.getElementById('undoButton').disabled = isReadOnly || !hasPrimaryKey || !hasEditing;
		}
		function recordCellEdit(cell) {
			const row = cell.closest('tr[data-row-index]');
			if (!row) {
				return;
			}
			const rowIndex = row.dataset.rowIndex;
			const columnName = cell.dataset.columnName;
			const originalValue = cell.dataset.originalValue;
			const nextValue = cell.innerText;
			if (!editing[rowIndex]) {
				editing[rowIndex] = {};
			}
			if (nextValue === originalValue) {
				delete editing[rowIndex][columnName];
				if (Object.keys(editing[rowIndex]).length === 0) {
					delete editing[rowIndex];
				}
			} else {
				editing[rowIndex][columnName] =
					nextValue.toUpperCase() === 'NULL' ? null : nextValue;
			}
			updateToolbarState();
		}
		function saveEditedRows() {
			const edits = Object.entries(editing).map(([rowIndex, values]) => ({
				rowIndex: Number.parseInt(rowIndex, 10),
				values
			}));
			vscode.postMessage({
				type: 'saveEditedRows',
				edits
			});
		}
		function undoEditedRows() {
			if (!window.confirm('撤销全部？\\n您可以使用 ctrl-z(windows) 或 cmd-z(macos) 来撤销一小步')) {
				return;
			}
			for (const cell of document.querySelectorAll('[data-original-value]')) {
				cell.innerText = cell.dataset.originalValue;
			}
			for (const rowIndex of Object.keys(editing)) {
				delete editing[rowIndex];
			}
			updateToolbarState();
		}
		function deleteFocusedRow() {
			if (focusedRowIndex !== undefined) {
				deleteRow(focusedRowIndex);
			}
		}
		function copyFocusedRow() {
			if (focusedRowIndex !== undefined) {
				vscode.postMessage({
					type: 'copyRow',
					rowIndex: focusedRowIndex
				});
			}
		}
		function applyQueryOptions() {
			const filterKeyword = document.getElementById('filterKeyword').value;
			filterConditions = collectFilterConditions();
			const sortColumnName = currentState.sortColumnName || '';
			const sortDirection = currentState.sortDirection || 'asc';
			persistState({
				filterKeyword,
				filterConditions,
				sortColumnName,
				sortDirection,
				pageIndex: 0
			});
			vscode.postMessage({
				type: 'applyQueryOptions',
				filterKeyword,
				filterConditions,
				sortColumnName,
				sortDirection
			});
		}
		function emptySearch() {
			filterConditions = [];
			const filterKeyword = document.getElementById('filterKeyword');
			if (filterKeyword) {
				filterKeyword.value = '';
			}
			renderFilterConditions();
			persistState({
				filterKeyword: '',
				filterConditions: [],
				pageIndex: currentState.pageIndex
			});
		}
		function setAllColumns(checked) {
			for (const checkbox of document.querySelectorAll('#fieldsDialog [data-column-name]')) {
				checkbox.checked = checked;
			}
			applyColumnVisibility();
		}
		function invertColumns() {
			for (const checkbox of document.querySelectorAll('#fieldsDialog [data-column-name]')) {
				checkbox.checked = !checkbox.checked;
			}
			applyColumnVisibility();
		}
		function applyColumnVisibility() {
			const hiddenColumnNames = [];
			for (const checkbox of document.querySelectorAll('#fieldsDialog [data-column-name]')) {
				if (!checkbox.checked) {
					hiddenColumnNames.push(checkbox.dataset.columnName);
				}
			}
			updateColumnVisibilityInDocument(hiddenColumnNames);
			persistState({ hiddenColumnNames });
			vscode.postMessage({
				type: 'setVisibleColumns',
				hiddenColumnNames
			});
		}
		function updateColumnVisibilityInDocument(hiddenColumnNames) {
			const hiddenColumnNameSet = new Set(hiddenColumnNames);
			for (const cell of document.querySelectorAll('.pne [data-column-name]')) {
				cell.hidden = hiddenColumnNameSet.has(cell.dataset.columnName);
			}
		}
		document.addEventListener('keydown', (event) => {
			if (event.key === 'Escape') {
				closeDialog();
			}
		});
		for (const header of document.querySelectorAll('[data-sort-column]')) {
			header.addEventListener('click', () => sortByColumn(header.dataset.sortColumn));
		}
		for (const cell of document.querySelectorAll('.pne tbody td[data-column-name]')) {
			cell.addEventListener('click', () => setFocusedCell(cell));
			cell.addEventListener('input', () => recordCellEdit(cell));
		}
		for (const checkbox of document.querySelectorAll('#fieldsDialog [data-column-name]')) {
			checkbox.addEventListener('change', () => applyColumnVisibility());
		}`;
}
