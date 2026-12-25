/**
 * 汇集基础设施层多个数据库驱动共享的 SQL 标识符与字符串字面量转义函数。
 */

/**
 * 使用反引号转义 MySQL / MariaDB 标识符。
 *
 * @param {string} identifier 待转义的原始标识符。
 * @returns {string} 转义后的反引号标识符。
 */
export function escapeBacktickIdentifier(identifier: string): string {
  return `\`${identifier.replaceAll("`", "``")}\``;
}

/**
 * 使用方括号转义 SQL Server (MSSQL) 标识符。
 *
 * @param {string} identifier 待转义的原始标识符。
 * @returns {string} 转义后的方括号标识符。
 */
export function escapeBracketIdentifier(identifier: string): string {
  return `[${identifier.replaceAll("]", "]]")}]`;
}

/**
 * 使用双引号转义 PostgreSQL / SQLite3 标准 SQL 标识符。
 *
 * @param {string} identifier 待转义的原始标识符。
 * @returns {string} 转义后的双引号标识符。
 */
export function escapeDoubleQuotedIdentifier(identifier: string): string {
  return `"${identifier.replaceAll('"', '""')}"`;
}

/**
 * 将 SQL 字符串内容中的单引号转义为双写单引号（适用于 PostgreSQL / MSSQL / SQLite3）。
 *
 * @param {string} value 待转义的原始字符串。
 * @returns {string} 不含外层单引号的转义结果。
 */
export function escapeSingleQuotedString(value: string): string {
  return value.replaceAll("'", "''");
}

/**
 * 转义 MySQL 字符串字面量内容（反斜杠与控制字符转义）。
 *
 * @param {string} value 待转义的原始字符串。
 * @returns {string} 不含外层单引号的转义结果。
 */
export function escapeMySqlString(value: string): string {
  return value
    .replaceAll("\\", "\\\\")
    .replaceAll("\0", "\\0")
    .replaceAll("\n", "\\n")
    .replaceAll("\r", "\\r")
    .replaceAll("\b", "\\b")
    .replaceAll("\t", "\\t")
    .replaceAll("\u001a", "\\Z")
    .replaceAll("'", "\\'");
}
