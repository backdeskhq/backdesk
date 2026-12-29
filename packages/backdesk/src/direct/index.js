// Direct connection: backdesk({ database: 'postgres://…' }), without any model of the host.
//
// The tables are read from the database and turned into Sequelize models, which the Sequelize connector
// then serves like the models a host would pass. So an app written with Prisma, Drizzle, TypeORM, Kysely or
// plain SQL gets the same panel.
//
// This is the one place that requires sequelize itself: here there is no copy of the host to share a
// connection with. It is loaded only when the `database` option is used.
const crypto = require('crypto');
const brand = require('../brand');

// Tables that belong to a tool, not to the app. `tables: [...]` brings one back.
const TOOL_TABLES = [
  brand.tableName,
  '_prisma_migrations',
  '__drizzle_migrations',
  'SequelizeMeta',
  'SequelizeData',
  'knex_migrations',
  'knex_migrations_lock',
  'kysely_migration',
  'kysely_migration_lock',
  'typeorm_metadata',
  'mikro_orm_migrations',
  'migrations',
  'schema_migrations',
  'ar_internal_metadata',
  'django_migrations',
  'alembic_version',
  'flyway_schema_history',
  'sqlite_sequence',
  'spatial_ref_sys'
];

const CREATED_AT = ['createdAt', 'created_at'];
const UPDATED_AT = ['updatedAt', 'updated_at'];

// PostgreSQL arrays: the element type, from the `udt_name` of the column
const PG_ARRAY_ELEMENTS = {
  _int2: 'INTEGER',
  _int4: 'INTEGER',
  _int8: 'BIGINT',
  _float4: 'FLOAT',
  _float8: 'DOUBLE',
  _numeric: 'DECIMAL',
  _bool: 'BOOLEAN',
  _uuid: 'UUID',
  _text: 'TEXT',
  _varchar: 'STRING'
};

// A wrong option, or a database with nothing to show: trying again would not help
const fail = message => {
  const error = new Error(`${brand.name}: ${message}`);
  error.isConfigError = true;
  throw error;
};

const isPlainObject = value => !!value && typeof value === 'object' && !Array.isArray(value);

const isNameList = value => Array.isArray(value) && value.every(name => typeof name === 'string' && !!name);

// 'postgres://…', or { url, tables?, exclude?, tableOptions?, options? }
const readSettings = database => {
  const settings = typeof database === 'string' ? { url: database } : database;
  if (!isPlainObject(settings) || typeof settings.url !== 'string' || !settings.url) {
    fail('the "database" option must be a connection URL ("postgres://user:password@host/db") or { url, tables?, exclude?, tableOptions?, options? }');
  }
  ['tables', 'exclude'].forEach(name => {
    if (typeof settings[name] !== 'undefined' && !isNameList(settings[name])) {
      fail(`database.${name} must be an array of table names`);
    }
  });
  const tableOptions = typeof settings.tableOptions === 'undefined' ? {} : settings.tableOptions;
  if (!isPlainObject(tableOptions) || Object.values(tableOptions).some(entry => !isPlainObject(entry))) {
    fail('database.tableOptions must be an object { <table>: { slug?, actions?, segments?, options? } }');
  }
  if (typeof settings.options !== 'undefined' && !isPlainObject(settings.options)) {
    fail('database.options must be an object (the options of the Sequelize constructor, such as dialectOptions)');
  }
  return {
    url: settings.url,
    tables: settings.tables || null,
    exclude: settings.exclude || [],
    tableOptions,
    options: settings.options || {}
  };
};

const loadSequelize = () => {
  try {
    return require('sequelize').Sequelize;
  }
  catch(e) {
    return fail('the "database" option needs the sequelize package and the driver of your database: npm install sequelize pg (or mysql2, mariadb, sqlite3, tedious)');
  }
};

// PostgreSQL, `timestamp without time zone` (what Prisma and Drizzle write by default): the column holds a
// UTC time, and Sequelize writes it as such, but the driver reads it back in the time zone of the machine.
// Read as UTC too, on this connection only: the `pg` module of the host is left as it is.
const PG_TIMESTAMP_OID = 1114;

const parseUtcTimestamp = value => {
  const date = new Date(`${String(value).replace(' ', 'T')}Z`);
  return Number.isNaN(date.getTime()) ? value : date;
};

const readTimestampsAsUtc = sequelize => {
  const manager = sequelize.connectionManager;
  if (sequelize.getDialect() !== 'postgres' || !manager || typeof manager._clearTypeParser !== 'function' || !(manager.oidParserMap instanceof Map)) {
    return;
  }
  // Sequelize empties its parsers when it learns the types of the database (enums): set again each time
  const clear = manager._clearTypeParser.bind(manager);
  manager._clearTypeParser = () => {
    clear();
    manager.oidParserMap.set(PG_TIMESTAMP_OID, parseUtcTimestamp);
  };
  manager.oidParserMap.set(PG_TIMESTAMP_OID, parseUtcTimestamp);
};

// Opens the connection. Synchronous: a wrong option or a missing driver stops the boot of the host.
const open = database => {
  const settings = readSettings(database);
  const Sequelize = loadSequelize();
  let sequelize;
  try {
    sequelize = new Sequelize(settings.url, { logging: false, ...settings.options });
  }
  catch(e) {
    fail(`the database could not be opened (${e.message})`);
  }
  readTimestampsAsUtc(sequelize);
  return { sequelize, settings };
};

// "ENUM('free','pro')" -> ['free', 'pro']
const parseEnumValues = raw => {
  const values = [];
  const pattern = /'((?:[^']|'')*)'/g;
  let match = pattern.exec(raw);
  while (match) {
    values.push(match[1].replace(/''/g, '\''));
    match = pattern.exec(raw);
  }
  return values;
};

// "VARCHAR(30)" -> 30
const parseLength = raw => {
  const match = /\((\d+)\)/.exec(String(raw || ''));
  return match ? Number(match[1]) : null;
};

// The type the database reports for a column -> the name of a Sequelize data type, and what it needs.
// `null` for a column the panel cannot show (binary data).
const readType = (column, dialect, arrayElement) => {
  const raw = String(column.type || '').toUpperCase().trim();
  const base = raw.replace(/\(.*$/, '').trim();

  // PostgreSQL enum
  if (Array.isArray(column.special) && column.special.length) {
    return { key: 'ENUM', values: column.special };
  }
  if (base === 'ENUM') {
    const values = parseEnumValues(String(column.type));
    return values.length ? { key: 'ENUM', values } : { key: 'STRING' };
  }
  if (base === 'ARRAY') {
    return { key: 'ARRAY', element: PG_ARRAY_ELEMENTS[arrayElement] || 'TEXT' };
  }
  if (raw === 'TINYINT(1)' || ['BOOLEAN', 'BOOL', 'BIT'].includes(base)) {
    return { key: 'BOOLEAN' };
  }
  if (['BIGINT', 'INT8', 'BIGSERIAL', 'BIGINT UNSIGNED'].includes(base)) {
    return { key: 'BIGINT', integer: true };
  }
  if (/^(INT|INTEGER|SMALLINT|MEDIUMINT|TINYINT|INT2|INT4|SERIAL|SMALLSERIAL|YEAR)( UNSIGNED)?$/.test(base)) {
    return { key: 'INTEGER', integer: true };
  }
  if (/^(DECIMAL|NUMERIC|MONEY|SMALLMONEY)/.test(base)) {
    return { key: 'DECIMAL' };
  }
  if (/^(DOUBLE|FLOAT8)/.test(base)) {
    return { key: 'DOUBLE' };
  }
  if (/^(FLOAT|REAL|FLOAT4)/.test(base)) {
    return { key: 'FLOAT' };
  }
  if (['UUID', 'UNIQUEIDENTIFIER'].includes(base)) {
    return { key: 'UUID', text: true };
  }
  if (base === 'JSONB') {
    return { key: dialect === 'postgres' ? 'JSONB' : 'JSON' };
  }
  if (base === 'JSON') {
    return { key: 'JSON' };
  }
  if (/^(TIMESTAMP|DATETIME|SMALLDATETIME)/.test(base)) {
    return { key: 'DATE', date: true, length: parseLength(raw) };
  }
  if (base === 'DATE') {
    return { key: 'DATEONLY' };
  }
  if (/^TIME/.test(base)) {
    return { key: 'TIME' };
  }
  if (/^(TEXT|TINYTEXT|MEDIUMTEXT|LONGTEXT|CLOB|NTEXT)/.test(base)) {
    // On PostgreSQL and SQLite, TEXT is the everyday string (what Prisma writes for a `String`): a line,
    // not a box of several lines. A long value still opens in a box, and `display: 'text'` forces it.
    return { key: ['postgres', 'sqlite'].includes(dialect) ? 'STRING' : 'TEXT', text: true };
  }
  if (/(BLOB|BYTEA|BINARY|IMAGE)/.test(base)) {
    return null;
  }
  // VARCHAR, CHAR, CITEXT, and whatever is not known: shown as text
  return { key: 'STRING', text: true, length: parseLength(raw) };
};

const toDataType = (type, DataTypes) => {
  if (type.key === 'ENUM') {
    return DataTypes.ENUM(...type.values);
  }
  if (type.key === 'ARRAY') {
    return DataTypes.ARRAY(DataTypes[type.element]);
  }
  // DATETIME(3): the fraction of a second is only written when the type says how long it is
  if (type.key === 'DATE' && type.length) {
    return DataTypes.DATE(type.length);
  }
  return DataTypes[type.key];
};

// An identifier the database does not generate (Prisma's `@default(cuid())` or `@default(uuid())`, computed by
// its client): one is written when the form leaves it empty
const generateId = length => () => {
  if (length && length < 36) {
    return crypto.randomBytes(Math.ceil(length / 2)).toString('hex').slice(0, length);
  }
  return crypto.randomUUID();
};

const hasDefault = column => column.defaultValue !== null && typeof column.defaultValue !== 'undefined';

// Names of the tables, whatever the shape the dialect answers with
const listTables = async sequelize => {
  const tables = await sequelize.getQueryInterface().showAllTables();
  return tables
    .map(table => (typeof table === 'string' ? table : table && (table.tableName || table.name)))
    .filter(name => typeof name === 'string' && !!name);
};

// { table: { column: udt_name } } of the array columns (PostgreSQL only)
const readArrayElements = async sequelize => {
  const elements = {};
  if (sequelize.getDialect() !== 'postgres') {
    return elements;
  }
  const [rows] = await sequelize.query(
    'SELECT table_name, column_name, udt_name FROM information_schema.columns WHERE table_schema = current_schema() AND data_type = \'ARRAY\''
  );
  rows.forEach(row => {
    elements[row.table_name] = elements[row.table_name] || {};
    elements[row.table_name][row.column_name] = row.udt_name;
  });
  return elements;
};

// One table -> the attributes and options of its model, or the reason why it is left out
const readTable = (table, columns, dialect, arrayElements, DataTypes) => {
  const names = Object.keys(columns);
  const primaryKeys = names.filter(name => columns[name].primaryKey === true);
  if (!primaryKeys.length) {
    return { skipped: 'no primary key' };
  }

  const types = {};
  names.forEach(name => {
    types[name] = readType(columns[name], dialect, arrayElements[name]);
  });
  if (primaryKeys.some(name => types[name] === null)) {
    return { skipped: 'binary primary key' };
  }

  // Dates the panel keeps up to date itself, as an ORM would: the database has no default for `updated_at`
  const createdAt = CREATED_AT.find(name => types[name] && types[name].date && !columns[name].primaryKey) || false;
  const updatedAt = UPDATED_AT.find(name => types[name] && types[name].date && !columns[name].primaryKey) || false;

  const attributes = {};
  names.forEach(name => {
    const column = columns[name];
    const type = types[name];
    if (type === null) {
      return;
    }
    if (name === createdAt || name === updatedAt) {
      attributes[name] = { type: toDataType(type, DataTypes), field: name, allowNull: false };
      return;
    }
    const attribute = {
      type: toDataType(type, DataTypes),
      field: name,
      primaryKey: column.primaryKey === true,
      // A column with a default of its own is not asked for: the database fills it
      allowNull: column.allowNull !== false || hasDefault(column)
    };
    if (attribute.primaryKey && primaryKeys.length === 1 && !hasDefault(column)) {
      // MySQL says which key counts by itself. Elsewhere a lone integer key does (serial, identity, rowid).
      const counts = ['mysql', 'mariadb'].includes(dialect) ? column.autoIncrement === true : type.integer === true;
      if (type.integer && (counts || column.autoIncrement === true)) {
        attribute.autoIncrement = true;
        attribute.allowNull = true;
      }
      else if (type.text) {
        attribute.defaultValue = generateId(type.length);
      }
    }
    else if (column.autoIncrement === true || /^nextval\(/i.test(String(column.defaultValue || ''))) {
      attribute.autoIncrement = attribute.primaryKey;
      attribute.allowNull = true;
    }
    attributes[name] = attribute;
  });

  return {
    attributes,
    options: {
      tableName: table,
      freezeTableName: true,
      timestamps: !!(createdAt || updatedAt),
      createdAt,
      updatedAt
    },
    primaryKeys
  };
};

// Foreign keys -> BelongsTo associations, which is where the Sequelize connector reads the references.
// Only a key of one column that points to the primary key of a table of the panel.
const associate = (model, foreignKeys, byTable) => {
  const perConstraint = {};
  foreignKeys.forEach(foreignKey => {
    if (foreignKey.constraintName) {
      perConstraint[foreignKey.constraintName] = (perConstraint[foreignKey.constraintName] || 0) + 1;
    }
  });
  const done = [];
  foreignKeys.forEach(foreignKey => {
    const column = foreignKey.columnName;
    const target = byTable.get(foreignKey.referencedTableName);
    if (!target || !column || done.includes(column) || !model.rawAttributes[column]) {
      return;
    }
    if (foreignKey.constraintName && perConstraint[foreignKey.constraintName] > 1) {
      return;
    }
    const targetKeys = target.primaryKeyAttributes || [];
    if (targetKeys.length !== 1 || targetKeys[0] !== foreignKey.referencedColumnName) {
      return;
    }
    done.push(column);
    // The alias only names the join: it cannot be the name of a column
    model.belongsTo(target, { foreignKey: column, targetKey: targetKeys[0], as: `__${column}`, constraints: false });
  });
};

// Reads the tables and defines one model per table.
// -> { models: [Model | { model, slug?, actions?, segments?, options? }], skipped: [{ table, reason }] }
const introspect = async ({ sequelize, settings }) => {
  const { DataTypes } = sequelize.constructor;
  const dialect = sequelize.getDialect();
  const queryInterface = sequelize.getQueryInterface();

  await sequelize.authenticate();

  const all = await listTables(sequelize);
  if (settings.tables) {
    const unknown = settings.tables.filter(name => !all.includes(name));
    if (unknown.length) {
      fail(`database.tables: no table named ${unknown.map(name => `"${name}"`).join(', ')} in the database`);
    }
  }
  const unknownOptions = Object.keys(settings.tableOptions).filter(name => !all.includes(name));
  if (unknownOptions.length) {
    fail(`database.tableOptions: no table named ${unknownOptions.map(name => `"${name}"`).join(', ')} in the database`);
  }
  const wanted = (settings.tables || all.filter(name => !TOOL_TABLES.includes(name)))
    .filter(name => !settings.exclude.includes(name) && name !== brand.tableName)
    .sort((a, b) => a.localeCompare(b));

  const arrayElements = await readArrayElements(sequelize);
  const models = [];
  const skipped = [];
  const byTable = new Map();
  const foreignKeys = new Map();

  for (const table of wanted) {
    const columns = await queryInterface.describeTable(table);
    const description = readTable(table, columns, dialect, arrayElements[table] || {}, DataTypes);
    if (description.skipped) {
      skipped.push({ table, reason: description.skipped });
      continue;
    }
    const model = sequelize.define(table, description.attributes, description.options);
    models.push(model);
    byTable.set(table, model);
    foreignKeys.set(table, await queryInterface.getForeignKeyReferencesForTable(table));
  }

  models.forEach(model => {
    associate(model, foreignKeys.get(model.tableName) || [], byTable);
  });

  if (!models.length) {
    fail(`no table to show in the database${skipped.length ? ` (left out: ${skipped.map(entry => `${entry.table}, ${entry.reason}`).join('; ')})` : ''}`);
  }

  // Slug, actions, segments and rights of a table: the same shape as an entry of the `models` option
  const entries = models.map(model => {
    const options = settings.tableOptions[model.tableName];
    return options ? { ...options, model } : model;
  });

  return { models: entries, skipped };
};

module.exports = {
  open,
  introspect,
  readType,
  TOOL_TABLES
};
