// In-memory adapter (tests, and the `store` option for custom setups)
module.exports = () => {
  const rows = new Map();
  let sequence = 0;

  const key = (type, id) => `${type}/${id}`;

  const clone = row => ({
    ...row,
    data: JSON.parse(JSON.stringify(row.data)),
    created_at: new Date(row.created_at),
    updated_at: new Date(row.updated_at)
  });

  const matches = (row, type, query) => {
    if (row.type !== type) {
      return false;
    }
    if (typeof query.ref !== 'undefined' && row.ref !== query.ref) {
      return false;
    }
    if (query.refIn && !query.refIn.includes(row.ref)) {
      return false;
    }
    if (query.refPrefix && !(typeof row.ref === 'string' && row.ref.startsWith(query.refPrefix))) {
      return false;
    }
    if (query.before && !(row.created_at < query.before)) {
      return false;
    }
    if (query.after && !(row.created_at > query.after)) {
      return false;
    }
    if (query.updatedAfter && !(row.updated_at > query.updatedAfter)) {
      return false;
    }
    return true;
  };

  return {
    kind: 'memory',
    database: 'memory',

    init: async () => {},

    getRow: async (type, id) => {
      const row = rows.get(key(type, id));
      return row ? clone(row) : null;
    },

    findRows: async (type, query) => {
      const direction = query.order === 'desc' ? -1 : 1;
      let list = Array.from(rows.values())
        .filter(row => matches(row, type, query))
        .sort((a, b) => {
          const diff = a.created_at.getTime() - b.created_at.getTime();
          return (diff !== 0 ? diff : a.seq - b.seq) * direction;
        });
      if (query.offset) {
        list = list.slice(query.offset);
      }
      if (query.limit) {
        list = list.slice(0, query.limit);
      }
      return list.map(clone);
    },

    countRows: async (type, query) => {
      return Array.from(rows.values()).filter(row => matches(row, type, query)).length;
    },

    insertRow: async row => {
      // One id space, like the primary key of the SQL table
      const exists = Array.from(rows.values()).some(r => r.id === row.id);
      if (exists) {
        throw new Error('Store: duplicate id');
      }
      sequence += 1;
      rows.set(key(row.type, row.id), { ...clone(row), seq: sequence });
    },

    replaceRow: async row => {
      const current = rows.get(key(row.type, row.id));
      if (!current) {
        return;
      }
      rows.set(key(row.type, row.id), { ...clone(row), seq: current.seq });
    },

    removeRow: async (type, id) => {
      return rows.delete(key(type, id));
    },

    removeRows: async (type, query) => {
      let removed = 0;
      Array.from(rows.values()).forEach(row => {
        if (matches(row, type, query)) {
          rows.delete(key(row.type, row.id));
          removed += 1;
        }
      });
      return removed;
    }
  };
};
