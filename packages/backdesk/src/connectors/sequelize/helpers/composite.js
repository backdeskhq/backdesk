const _ = require('lodash');

// Composite primary keys: the id of an item is its key values, URI encoded and joined by "|"
const _SEP = '|';

const isScalar = value => ['string', 'number', 'bigint'].includes(typeof value);

const composite = {
  ID_FIELD: 'amCompositeId',

  annotateItems: (keys, items) => {
    if (keys.length > 1) {
      items.forEach(item => {
        item[composite.ID_FIELD] = composite._compositeKey(keys, item);
      });
    }
  },

  // `Op` comes from the Sequelize copy of the host app (model.sequelize.constructor.Op)
  getSequelizeWhereClause: (keys, ids, Op) => {
    if (!Array.isArray(keys) || keys.length === 0) {
      throw new Error('This model has no primary key');
    }

    // Only scalar ids: an object would be read by Sequelize as a condition
    const safeIds = (Array.isArray(ids) ? ids : [ids]).filter(isScalar);

    if (keys.length === 1) {
      return { [keys[0]]: safeIds };
    }

    const stringIds = safeIds.map(String);

    if (stringIds.length === 1) {
      return _.zipObject(keys, composite._getKeyValues(keys, stringIds[0]));
    }

    return {
      [Op.or]: stringIds.map(id => _.zipObject(keys, composite._getKeyValues(keys, id)))
    };
  },

  _getKeyValues: (keys, id) => {
    const unpacked = id
      .split(_SEP)
      .map(key => {
        if (key === 'null') {
          return null;
        }
        try {
          return decodeURIComponent(key);
        }
        catch(e) {
          return key;
        }
      });

    if (keys.length !== unpacked.length) {
      throw new Error('Invalid composite key');
    }

    return unpacked;
  },

  _compositeKey: (keys, item) => {
    return keys
      .map(field => {
        let idValue = item[field];
        // If this is a relationship
        if (idValue && typeof idValue === 'object' && typeof idValue.id !== 'undefined') {
          idValue = idValue.id;
        }
        return encodeURIComponent(idValue === null || typeof idValue === 'undefined' ? 'null' : idValue);
      })
      .join(_SEP);
  }
};

module.exports = composite;
