// MongoDB adapter. Uses the connection of the models that were passed to backdesk()
// (`model.db`), never its own copy of mongoose: two copies do not share connections.
// Once the connection is open we talk to the native driver collection, whose promise
// API is the same from the driver shipped with Mongoose 5.9 up to Mongoose 8.
const brand = require('../brand');

const CONNECT_TIMEOUT = 30000;

// A prefix match written as a range (no regular expression built from a value)
const prefixUpperBound = prefix => {
  return prefix.slice(0, -1) + String.fromCharCode(prefix.charCodeAt(prefix.length - 1) + 1);
};

module.exports = model => {
  if (!model || !model.db) {
    throw new Error('Store: a Mongoose model is required');
  }
  const connection = model.db;

  const waitForConnection = () => {
    if (connection.readyState === 1 && connection.db) {
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      let timer = null;
      const done = () => {
        clearTimeout(timer);
        connection.removeListener('connected', done);
        connection.removeListener('open', done);
        resolve();
      };
      timer = setTimeout(() => {
        connection.removeListener('connected', done);
        connection.removeListener('open', done);
        reject(new Error('Store: the Mongoose connection is not open'));
      }, CONNECT_TIMEOUT);
      if (typeof timer.unref === 'function') {
        timer.unref();
      }
      connection.once('connected', done);
      connection.once('open', done);
    });
  };

  const collection = async () => {
    await waitForConnection();
    return connection.db.collection(brand.tableName);
  };

  const toRow = doc => {
    if (!doc) {
      return null;
    }
    return {
      id: String(doc._id),
      type: doc.type,
      ref: typeof doc.ref === 'undefined' ? null : doc.ref,
      data: doc.data || {},
      created_at: doc.created_at,
      updated_at: doc.updated_at
    };
  };

  const buildFilter = (type, query) => {
    const filter = { type };
    const and = [];
    if (typeof query.ref !== 'undefined') {
      and.push({ ref: query.ref });
    }
    if (query.refIn) {
      and.push({ ref: { $in: query.refIn } });
    }
    if (query.refPrefix) {
      and.push({ ref: { $gte: query.refPrefix, $lt: prefixUpperBound(query.refPrefix) } });
    }
    const createdAt = {};
    if (query.before) {
      createdAt.$lt = query.before;
    }
    if (query.after) {
      createdAt.$gt = query.after;
    }
    if (Object.keys(createdAt).length) {
      and.push({ created_at: createdAt });
    }
    if (query.updatedAfter) {
      and.push({ updated_at: { $gt: query.updatedAfter } });
    }
    if (and.length) {
      filter.$and = and;
    }
    return filter;
  };

  return {
    kind: 'mongoose',
    database: 'mongodb',

    init: async () => {
      const col = await collection();
      await col.createIndex({ type: 1, ref: 1 });
      await col.createIndex({ type: 1, created_at: -1 });
      await col.createIndex({ type: 1, updated_at: -1 });
    },

    getRow: async (type, id) => {
      const col = await collection();
      return toRow(await col.findOne({ _id: String(id), type }));
    },

    findRows: async (type, query) => {
      const col = await collection();
      const direction = query.order === 'desc' ? -1 : 1;
      let cursor = col.find(buildFilter(type, query)).sort({ created_at: direction, _id: direction });
      if (query.offset) {
        cursor = cursor.skip(query.offset);
      }
      if (query.limit) {
        cursor = cursor.limit(query.limit);
      }
      const docs = await cursor.toArray();
      return docs.map(toRow);
    },

    countRows: async (type, query) => {
      const col = await collection();
      return col.countDocuments(buildFilter(type, query));
    },

    insertRow: async row => {
      const col = await collection();
      await col.insertOne({
        _id: row.id,
        type: row.type,
        ref: row.ref,
        data: row.data,
        created_at: row.created_at,
        updated_at: row.updated_at
      });
    },

    replaceRow: async row => {
      const col = await collection();
      await col.updateOne(
        { _id: row.id, type: row.type },
        { $set: { ref: row.ref, data: row.data, updated_at: row.updated_at } }
      );
    },

    removeRow: async (type, id) => {
      const col = await collection();
      const result = await col.deleteOne({ _id: String(id), type });
      return !!result && result.deletedCount > 0;
    },

    removeRows: async (type, query) => {
      const col = await collection();
      const filter = { type };
      if (typeof query.ref !== 'undefined') {
        filter.ref = query.ref;
      }
      const result = await col.deleteMany(filter);
      return (result && result.deletedCount) || 0;
    }
  };
};
