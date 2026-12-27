// A free, read-only SQL query, for the AI agents whose key allows it (MCP `sql_query` tool).
// Not an HTTP handler.
//
// What keeps it read-only:
//   1. one statement, starting with SELECT or WITH, without ";"
//   2. it is run as a subquery, `SELECT * FROM (<query>) AS bd_query LIMIT n`: only a query that
//      returns rows is valid there, on every dialect (INSERT / UPDATE / DELETE, data-modifying
//      CTEs and SELECT ... INTO are syntax errors in a subquery), and the rows are capped
//   3. PostgreSQL, MySQL, MariaDB: inside a READ ONLY transaction, enforced by the database
// and a time limit where the database has one. What it does NOT limit: the tables and the
// columns that are read. For that, connect the host app with a database user that only sees them.
const MAX_LENGTH = 20000;
const SUPPORTED = ['postgres', 'mysql', 'mariadb', 'sqlite'];

class RawQueryError extends Error {}

module.exports = _conf => {
  const getSequelize = () => {
    const modelConfig = _conf.models.find(m => !!m.model && !!m.model.sequelize);
    return modelConfig ? modelConfig.model.sequelize : null;
  };

  // -> the statement, trimmed, without its final ";"
  const clean = sql => {
    if (typeof sql !== 'string' || !sql.trim()) {
      throw new RawQueryError('"sql" is required');
    }
    if (sql.length > MAX_LENGTH) {
      throw new RawQueryError(`The query is longer than ${MAX_LENGTH} characters`);
    }
    const statement = sql.trim().replace(/;\s*$/, '');
    if (statement.includes('\0')) {
      throw new RawQueryError('Invalid character in the query');
    }
    if (statement.includes(';')) {
      throw new RawQueryError('Only one statement is allowed, without ";" (not even inside a text value)');
    }
    if (!/^(select|with)\b/i.test(statement)) {
      throw new RawQueryError('Only SELECT queries are allowed (the statement must start with SELECT or WITH)');
    }
    return statement;
  };

  // -> { rows, truncated }
  const rawQuery = async (sql, { maxRows = 500, timeoutMs = 10000 } = {}) => {
    const sequelize = getSequelize();
    if (!sequelize) {
      throw new RawQueryError('No database connection');
    }
    const dialect = sequelize.getDialect();
    if (!SUPPORTED.includes(dialect)) {
      throw new RawQueryError(`Free queries are not available on ${dialect}`);
    }
    const statement = clean(sql);
    const limit = Math.min(Math.max(parseInt(maxRows, 10) || 500, 1), 5000);
    const timeout = Math.min(Math.max(parseInt(timeoutMs, 10) || 10000, 100), 60000);
    const QueryTypes = sequelize.constructor.QueryTypes;

    // One more row than the limit, to know whether the result was cut
    let wrapped = `SELECT * FROM (${statement}\n) AS bd_query LIMIT ${limit + 1}`;
    if (dialect === 'mysql') {
      wrapped = `SELECT /*+ MAX_EXECUTION_TIME(${timeout}) */ * FROM (${statement}\n) AS bd_query LIMIT ${limit + 1}`;
    }
    else if (dialect === 'mariadb') {
      wrapped = `SET STATEMENT max_statement_time=${Math.ceil(timeout / 1000)} FOR ${wrapped}`;
    }

    let rows;
    try {
      rows = await sequelize.transaction(async transaction => {
        if (dialect === 'postgres') {
          await sequelize.query('SET TRANSACTION READ ONLY', { transaction });
          await sequelize.query(`SET LOCAL statement_timeout = ${timeout}`, { transaction });
        }
        else if (dialect === 'mysql' || dialect === 'mariadb') {
          // Replaces the (empty) transaction Sequelize just opened on this connection
          await sequelize.query('START TRANSACTION READ ONLY', { transaction });
        }
        return sequelize.query(wrapped, { type: QueryTypes.SELECT, transaction, raw: true });
      });
    }
    catch(e) {
      // The message of the database helps the agent to fix its query
      throw new RawQueryError(e && e.message ? String(e.message).slice(0, 500) : 'The query failed');
    }

    const list = Array.isArray(rows) ? rows : [];
    return { rows: list.slice(0, limit), truncated: list.length > limit };
  };

  rawQuery.RawQueryError = RawQueryError;
  return rawQuery;
};
