const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { Sequelize, DataTypes } = require('sequelize');
const storeLib = require('../src/store');

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// The same contract for every adapter
const contract = getStore => {
  let store;

  beforeAll(async () => {
    store = await getStore();
    await store.init();
    // init is idempotent
    await store.init();
  });


  test('the decision of an agent request is taken once, even by callers arriving together', async () => {
    const agentStore = require('../src/mcp/agent-store')(store);
    const results = await Promise.all([1, 2, 3, 4, 5].map(() => agentStore.claimRequest('request-1')));
    expect(results.filter(claimed => claimed === true)).toHaveLength(1);
    expect(results.filter(claimed => claimed === false)).toHaveLength(4);
    // Later callers too, and another request is not affected
    expect(await agentStore.claimRequest('request-1')).toBe(false);
    expect(await agentStore.claimRequest('request-2')).toBe(true);
  });
  test('insert returns a flattened document', async () => {
    const doc = await store.insert('user', { email: 'a@b.c', nested: { n: 1 }, at: new Date('2026-01-01T00:00:00Z') }, { ref: 'a@b.c' });
    expect(doc._id).toMatch(/^[a-f0-9]{32}$/);
    expect(doc.email).toBe('a@b.c');
    expect(doc.nested).toEqual({ n: 1 });
    // Dates are stored as ISO strings, whatever the database
    expect(doc.at).toBe('2026-01-01T00:00:00.000Z');
    expect(typeof doc.created_date).toBe('string');
    expect(doc.updated_date).toBe(doc.created_date);

    const again = await store.get('user', doc._id);
    expect(again).toEqual(doc);
  });

  test('get / findOne return null when nothing matches', async () => {
    expect(await store.get('user', 'ffffffffffffffffffffffffffffffff')).toBeNull();
    expect(await store.get('user', { $ne: '' })).toBeNull();
    expect(await store.findOne('user', { ref: 'nobody@b.c' })).toBeNull();
  });

  test('types are isolated', async () => {
    const doc = await store.insert('role', { name: 'Support' });
    expect(await store.get('user', doc._id)).toBeNull();
    expect((await store.get('role', doc._id)).name).toBe('Support');
  });

  test('findOne by ref, custom id, duplicate id refused', async () => {
    await store.insert('setting', { value: 1 }, { id: 'setting_x', ref: 'x' });
    expect((await store.findOne('setting', { ref: 'x' }))._id).toBe('setting_x');
    await expect(store.insert('setting', { value: 2 }, { id: 'setting_x', ref: 'x' })).rejects.toBeTruthy();
    await expect(store.insert('setting', { value: 2 }, { id: 'not valid!' })).rejects.toBeTruthy();
  });

  test('update is a shallow merge, replace overwrites, ref can change', async () => {
    const doc = await store.insert('thing', { a: 1, b: { x: 1 } }, { ref: 'one' });
    await sleep(5);
    const updated = await store.update('thing', doc._id, { b: { y: 2 }, c: 3 });
    expect(updated).toMatchObject({ a: 1, b: { y: 2 }, c: 3 });
    expect(new Date(updated.updated_date).getTime()).toBeGreaterThan(new Date(doc.updated_date).getTime());
    expect(updated.created_date).toBe(doc.created_date);
    expect((await store.findOne('thing', { ref: 'one' }))._id).toBe(doc._id);

    const untouched = await store.update('thing', doc._id, { d: 4 }, { touch: false });
    expect(untouched.updated_date).toBe(updated.updated_date);

    const replaced = await store.replace('thing', doc._id, { only: true }, { ref: 'two' });
    expect(replaced.a).toBeUndefined();
    expect(replaced.only).toBe(true);
    expect(await store.findOne('thing', { ref: 'one' })).toBeNull();
    expect((await store.findOne('thing', { ref: 'two' }))._id).toBe(doc._id);

    expect(await store.update('thing', 'ffffffffffffffffffffffffffffffff', { a: 1 })).toBeNull();
  });

  test('find: ref, refIn, refPrefix, order, limit, offset, dates, count', async () => {
    const created = [];
    for (let i = 0; i < 5; i++) {
      created.push(await store.insert('feed', { n: i }, { ref: i < 3 ? `orders:${i}` : 'order_items:*' }));
      await sleep(5);
    }

    expect((await store.find('feed', {})).map(d => d.n)).toEqual([0, 1, 2, 3, 4]);
    expect((await store.find('feed', { order: 'desc' })).map(d => d.n)).toEqual([4, 3, 2, 1, 0]);
    expect((await store.find('feed', { order: 'desc', limit: 2, offset: 1 })).map(d => d.n)).toEqual([3, 2]);
    expect((await store.find('feed', { ref: 'orders:1' })).map(d => d.n)).toEqual([1]);
    expect((await store.find('feed', { refIn: ['orders:0', 'orders:2'] })).map(d => d.n)).toEqual([0, 2]);
    // A prefix is not a pattern: "_" and "%" are plain characters
    expect((await store.find('feed', { refPrefix: 'orders:' })).map(d => d.n)).toEqual([0, 1, 2]);
    expect((await store.find('feed', { refPrefix: 'order_items:' })).map(d => d.n)).toEqual([3, 4]);
    expect((await store.find('feed', { refPrefix: 'order%' })).length).toBe(0);

    expect((await store.find('feed', { after: created[2].created_date })).map(d => d.n)).toEqual([3, 4]);
    expect((await store.find('feed', { before: created[2].created_date })).map(d => d.n)).toEqual([0, 1]);

    await sleep(5);
    const mark = new Date();
    await sleep(5);
    await store.update('feed', created[1]._id, { touched: true });
    expect((await store.find('feed', { updatedAfter: mark })).map(d => d.n)).toEqual([1]);

    expect(await store.count('feed', {})).toBe(5);
    expect(await store.count('feed', { ref: 'order_items:*' })).toBe(2);
  });

  test('remove and removeWhere', async () => {
    const a = await store.insert('session', { u: 1 }, { ref: 'hash-a' });
    await store.insert('session', { u: 2 }, { ref: 'hash-b' });
    await store.insert('session', { u: 3 }, { ref: 'hash-b' });

    expect(await store.remove('session', a._id)).toBe(true);
    expect(await store.remove('session', a._id)).toBe(false);
    expect(await store.removeWhere('session', { ref: 'hash-b' })).toBe(2);
    expect(await store.count('session', {})).toBe(0);
  });

  test('an operator object can never be used as an id or a ref', async () => {
    await store.insert('secret', { v: 1 }, { ref: 'known' });
    expect(await store.findOne('secret', { ref: { $ne: null } })).toBeNull();
    expect(await store.get('secret', { $gt: '' })).toBeNull();
  });
};

describe('store: memory', () => {
  contract(async () => storeLib.memory());
});

describe('store: mongoose', () => {
  let mongo;
  let connection;

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    // A dedicated connection, opened AFTER the store is created: the adapter waits for it
    connection = mongoose.createConnection();
  });

  afterAll(async () => {
    await connection.close();
    await mongo.stop();
  });

  contract(async () => {
    const Model = connection.model('StoreThing', new mongoose.Schema({ name: String }));
    const store = storeLib.create({ orm: 'mongoose', model: Model });
    const pending = store.init();
    await connection.openUri(mongo.getUri('store_test'));
    await pending;
    return store;
  });

  test('everything lives in the _backdesk collection of the host database', async () => {
    const collections = await connection.db.listCollections().toArray();
    expect(collections.map(c => c.name)).toContain('_backdesk');
  });
});

describe(`store: sequelize (${process.env.BACKDESK_TEST_DB ? process.env.BACKDESK_TEST_DB.split(':')[0] : 'sqlite in memory'})`, () => {
  let sequelize;

  afterAll(async () => {
    await sequelize.close();
  });

  contract(async () => {
    // BACKDESK_TEST_DB=postgres://… (or mysql://…) runs the same contract on a real server
    sequelize = process.env.BACKDESK_TEST_DB
      ? new Sequelize(process.env.BACKDESK_TEST_DB, { logging: false })
      : new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false });
    await sequelize.getQueryInterface().dropTable('_backdesk').catch(() => {});
    const Model = sequelize.define('thing', { name: DataTypes.STRING });
    return storeLib.create({ orm: 'sequelize', model: Model });
  });

  test('only the _backdesk table is created (the host tables are not synced)', async () => {
    const tables = await sequelize.getQueryInterface().showAllTables();
    const names = tables.map(table => (typeof table === 'string' ? table : table.tableName));
    expect(names).toContain('_backdesk');
    expect(names).not.toContain('things');
    // On a database of its own, nothing else exists
    if (!process.env.BACKDESK_TEST_DB) {
      expect(names).toEqual(['_backdesk']);
    }
  });
});
