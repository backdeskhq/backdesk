// SQL adapter. Uses the Sequelize instance of the models that were passed to backdesk()
// (`model.sequelize`), never its own copy of sequelize.
// `data` is a TEXT column holding JSON so the same code runs on PostgreSQL, MySQL,
// MariaDB, SQLite and SQL Server.
const brand = require('../brand');

const DIALECTS = {
  postgres: 'postgresql',
  mysql: 'mysql',
  mariadb: 'mariadb',
  sqlite: 'sqlite',
  mssql: 'mssql'
};

module.exports = model => {
  if (!model || !model.sequelize) {
    throw new Error('Store: a Sequelize model is required');
  }
  const sequelize = model.sequelize;
  const Sequelize = sequelize.constructor;
  const { DataTypes, Op } = Sequelize;
  const dialect = typeof sequelize.getDialect === 'function' ? sequelize.getDialect() : 'sql';

  // MySQL / MariaDB: TEXT stops at 64 KB, LONGTEXT is needed. Elsewhere TEXT has no limit.
  const dataType = ['mysql', 'mariadb'].includes(dialect) ? DataTypes.TEXT('long') : DataTypes.TEXT;

  const Row = sequelize.models[brand.tableName] || sequelize.define(brand.tableName, {
    id: { type: DataTypes.STRING(32), primaryKey: true },
    type: { type: DataTypes.STRING(40), allowNull: false },
    ref: { type: DataTypes.STRING(190), allowNull: true },
    data: { type: dataType, allowNull: false },
    created_at: { type: DataTypes.DATE(3), allowNull: false },
    updated_at: { type: DataTypes.DATE(3), allowNull: false }
  }, {
    tableName: brand.tableName,
    freezeTableName: true,
    timestamps: false,
    indexes: [
      { name: `${brand.tableName}_type_ref`, fields: ['type', 'ref'] },
      { name: `${brand.tableName}_type_created`, fields: ['type', 'created_at'] },
      { name: `${brand.tableName}_type_updated`, fields: ['type', 'updated_at'] }
    ]
  });

  const toRow = instance => {
    if (!instance) {
      return null;
    }
    let data = {};
    try {
      data = JSON.parse(instance.data) || {};
    }
    catch(e) {
      data = {};
    }
    return {
      id: instance.id,
      type: instance.type,
      ref: instance.ref === undefined ? null : instance.ref,
      data,
      created_at: instance.created_at,
      updated_at: instance.updated_at
    };
  };

  const buildWhere = (type, query) => {
    const and = [{ type }];
    if (typeof query.ref !== 'undefined') {
      and.push({ ref: query.ref });
    }
    if (query.refIn) {
      and.push({ ref: { [Op.in]: query.refIn } });
    }
    if (query.refPrefix) {
      // A prefix, compared as plain text: SUBSTR(ref, 1, n) = prefix. No LIKE (its wildcards are not
      // escaped the same way everywhere) and no range (a range depends on the collation: with the
      // default one of MySQL, "orders:0" is not between "orders:" and "orders;").
      const Sequelize = sequelize.constructor;
      and.push(Sequelize.where(Sequelize.fn('SUBSTR', Sequelize.col('ref'), 1, query.refPrefix.length), query.refPrefix));
    }
    if (query.before) {
      and.push({ created_at: { [Op.lt]: query.before } });
    }
    if (query.after) {
      and.push({ created_at: { [Op.gt]: query.after } });
    }
    if (query.updatedAfter) {
      and.push({ updated_at: { [Op.gt]: query.updatedAfter } });
    }
    return { [Op.and]: and };
  };

  return {
    kind: 'sequelize',
    database: DIALECTS[dialect] || dialect,

    // Only this table is synced: the tables of the host app are never touched
    init: async () => {
      await Row.sync();
    },

    getRow: async (type, id) => {
      return toRow(await Row.findOne({ where: { id: String(id), type }, raw: true }));
    },

    findRows: async (type, query) => {
      const direction = query.order === 'desc' ? 'DESC' : 'ASC';
      const options = {
        where: buildWhere(type, query),
        order: [['created_at', direction], ['id', direction]],
        raw: true
      };
      if (query.limit) {
        options.limit = query.limit;
      }
      if (query.offset) {
        options.offset = query.offset;
        if (!options.limit) {
          // MySQL and SQLite refuse an OFFSET without a LIMIT
          options.limit = 1000000;
        }
      }
      const rows = await Row.findAll(options);
      return rows.map(toRow);
    },

    countRows: async (type, query) => {
      return Row.count({ where: buildWhere(type, query) });
    },

    insertRow: async row => {
      await Row.create({
        id: row.id,
        type: row.type,
        ref: row.ref,
        data: JSON.stringify(row.data),
        created_at: row.created_at,
        updated_at: row.updated_at
      });
    },

    replaceRow: async row => {
      await Row.update(
        { ref: row.ref, data: JSON.stringify(row.data), updated_at: row.updated_at },
        { where: { id: row.id, type: row.type } }
      );
    },

    removeRow: async (type, id) => {
      const removed = await Row.destroy({ where: { id: String(id), type } });
      return removed > 0;
    },

    removeRows: async (type, query) => {
      const where = { type };
      if (typeof query.ref !== 'undefined') {
        where.ref = query.ref;
      }
      return Row.destroy({ where });
    }
  };
};
