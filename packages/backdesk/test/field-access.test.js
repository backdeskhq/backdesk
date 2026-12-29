const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { Sequelize, DataTypes } = require('sequelize');

const { XHR, OWNER, createApp, setupOwner, login, request } = require('./helpers');

// The value of a masked or hidden field must not leave the database, whatever the way: description
// of the model, list, record, CSV export, filter, search, write. Same checks on both connectors,
// through the HTTP API.
//
//   password_hash  masked because of its name
//   pin            hidden because the model keeps it out of its queries
//   internal_note  hidden by the configuration
//   api_token      masked, an admin can reveal it
//   recovery_code  kept out of its queries by the model, opened to a reveal by the configuration
//   stripe_id      read-only
//   hashtags       not a secret, whatever "hash" says
const ACCOUNT = {
  email: 'ada@example.com',
  password_hash: 'scrypt$top-secret',
  pin: '4921',
  internal_note: 'do-not-show',
  api_token: 'tok_live_9f2c',
  recovery_code: 'rec-77-41',
  stripe_id: 'cus_123',
  hashtags: '#admin'
};
const HIDDEN = ['pin', 'internal_note'];
const MASKED = ['password_hash', 'api_token', 'recovery_code'];

const MODEL_SETTINGS = {
  accounts: {
    fields: [
      { name: 'internal_note', access: 'hidden' },
      { name: 'api_token', access: 'reveal' },
      { name: 'recovery_code', access: 'reveal' },
      { name: 'stripe_id', access: 'read' }
    ]
  }
};

const MIA = { email: 'mia@example.com', role: 'member', password: 'mia-password' };

const startMongoose = async () => {
  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri('backdesk_fields'));
  const Account = mongoose.model('Account', new mongoose.Schema({
    email: String,
    password_hash: String,
    pin: { type: String, select: false },
    internal_note: String,
    api_token: String,
    recovery_code: { type: String, select: false },
    stripe_id: String,
    hashtags: String
  }));
  const account = await Account.create(ACCOUNT);
  return {
    models: [{ model: Account, slug: 'accounts' }],
    id: String(account._id),
    read: async () => Account.findById(account._id).select('+pin +recovery_code').lean(),
    stop: async () => {
      await mongoose.disconnect();
      await mongo.stop();
    }
  };
};

const startSequelize = async () => {
  const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false });
  const Account = sequelize.define('Account', {
    email: DataTypes.STRING,
    password_hash: DataTypes.STRING,
    pin: DataTypes.STRING,
    internal_note: DataTypes.TEXT,
    api_token: DataTypes.STRING,
    recovery_code: DataTypes.STRING,
    stripe_id: DataTypes.STRING,
    hashtags: DataTypes.STRING
  }, { tableName: 'accounts', timestamps: false, defaultScope: { attributes: { exclude: ['pin', 'recovery_code'] } } });
  await sequelize.sync();
  const account = await Account.create(ACCOUNT);
  return {
    models: [{ model: Account, slug: 'accounts' }],
    id: String(account.id),
    read: async () => (await Account.unscoped().findByPk(account.id)).toJSON(),
    stop: async () => {
      await sequelize.close();
    }
  };
};

describe.each([
  ['mongoose', startMongoose],
  ['sequelize', startSequelize]
])('access to the fields (%s)', (name, start) => {
  let db;
  let owner;
  let mia;

  beforeAll(async () => {
    db = await start();
    const { app, admin } = createApp({ models: db.models, modelSettings: MODEL_SETTINGS, users: [{ ...OWNER, role: 'admin' }, MIA] });
    owner = await setupOwner(app, admin);
    mia = await login(app, MIA);
  });

  afterAll(async () => {
    await db.stop();
  });

  const expectNoSecret = value => {
    const text = JSON.stringify(value);
    [...HIDDEN, ...MASKED].forEach(field => expect(text).not.toContain(ACCOUNT[field]));
  };

  test('the model is described without the hidden fields, with the level of the others', async () => {
    const res = await owner.get('/admin/api/app/bootstrap');
    expect(res.status).toBe(200);
    expect(res.body.confirm_with).toBe('password');
    const model = res.body.models.find(m => m.slug === 'accounts');
    const levels = {};
    model.properties.forEach(property => {
      levels[property.path] = property.access || 'write';
    });
    HIDDEN.forEach(field => expect(levels).not.toHaveProperty(field));
    expect(levels).toMatchObject({ email: 'write', hashtags: 'write', stripe_id: 'read', password_hash: 'masked', api_token: 'reveal', recovery_code: 'reveal' });

    // Only an admin can reveal a value
    expect((await mia.get('/admin/api/app/bootstrap')).body.confirm_with).toBeNull();
  });

  test('the list and the record hold a mask, never the value, even when asked for', async () => {
    const asked = JSON.stringify(['email', ...HIDDEN, ...MASKED]);

    for (const headers of [{}, { 'AM-Model-Fields': asked }]) {
      const list = await owner.get('/admin/api/models/accounts').set(headers);
      expect(list.status).toBe(200);
      expect(list.body.data).toHaveLength(1);
      const item = await owner.get(`/admin/api/models/accounts/${db.id}`).set(headers);
      expect(item.status).toBe(200);

      [list.body.data[0], item.body.data].forEach(record => {
        expect(record.email).toBe(ACCOUNT.email);
        HIDDEN.forEach(field => expect(record).not.toHaveProperty(field));
        MASKED.forEach(field => expect(record[field]).toEqual({ type: 'masked' }));
      });
      expectNoSecret([list.body, item.body]);
    }

    const item = await owner.get(`/admin/api/models/accounts/${db.id}`);
    expect(item.body.data).toMatchObject({ stripe_id: ACCOUNT.stripe_id, hashtags: ACCOUNT.hashtags });
  });

  test('no filter, search nor sort tells their value', async () => {
    for (const field of ['password_hash', 'pin']) {
      const filters = JSON.stringify({ operator: 'and', list: [{ field, operator: 'starts_with', value: ACCOUNT[field].slice(0, 2) }] });
      const filtered = await owner.get('/admin/api/models/accounts').query({ filters });
      expect(filtered.status).toBe(403);
      expectNoSecret(filtered.body);
    }

    // A search only looks into the fields whose value is shown
    for (const query of [{ search: 'scrypt' }, { search: 'scrypt', 'search_in_fields[]': 'password_hash' }, { search: 'tok_live' }]) {
      const searched = await owner.get('/admin/api/models/accounts').query(query);
      expect(searched.status).toBe(200);
      expect(searched.body.data).toHaveLength(0);
    }

    const sorted = await owner.get('/admin/api/models/accounts').query({ order: JSON.stringify([['password_hash', 'ASC']]) });
    expect(sorted.status).toBe(200);
    expectNoSecret(sorted.body);
  });

  test('the CSV export leaves them out', async () => {
    const res = await owner.post('/admin/api/models/accounts/export_csv').set(XHR).send({ data: { ids: [db.id] } });
    expect(res.status).toBe(200);
    expect(res.body.data).toContain(ACCOUNT.email);
    const columns = res.body.data.split('\n')[0].split(',');
    [...HIDDEN, ...MASKED].forEach(field => expect(columns).not.toContain(field));
    expectNoSecret(res.body);
  });

  test('only the fields at the "write" level are written', async () => {
    for (const data of [{ password_hash: 'x' }, { pin: '0000' }, { internal_note: 'x' }, { api_token: 'x' }, { stripe_id: 'x' }, { email: 'new@example.com', password_hash: 'x' }]) {
      const res = await owner.put(`/admin/api/models/accounts/${db.id}`).set(XHR).send({ data });
      expect(res.status).toBe(403);
    }
    const created = await owner.post('/admin/api/models/accounts/create').set(XHR).send({ data: { email: 'eve@example.com', password_hash: 'x' } });
    expect(created.status).toBe(403);

    // Nothing was written
    expect(await db.read()).toMatchObject(ACCOUNT);

    const allowed = await owner.put(`/admin/api/models/accounts/${db.id}`).set(XHR).send({ data: { hashtags: '#owner' } });
    expect(allowed.status).toBe(200);
    expect(await db.read()).toMatchObject({ ...ACCOUNT, hashtags: '#owner' });
  });

  test('an admin reveals a "reveal" field after confirming their password, and it is audited', async () => {
    const reveal = (agent, body) => agent.post(`/admin/api/models/accounts/${db.id}/reveal`).set(XHR).send(body);

    const wrong = await reveal(owner, { field: 'api_token', password: 'not-my-password' });
    expect(wrong.status).toBe(403);
    expect(wrong.body.code).toBe('invalid_confirmation');

    const missing = await reveal(owner, { field: 'api_token' });
    expect(missing.body.code).toBe('invalid_confirmation');

    // Masked and hidden fields are never revealed, whatever the password
    for (const field of ['password_hash', 'pin', 'internal_note', 'email', 'nope']) {
      const refused = await reveal(owner, { field, password: OWNER.password });
      expect(refused.status).toBe(403);
      expect(refused.body.code).toBe('not_revealable');
    }

    const member = await reveal(mia, { field: 'api_token', password: MIA.password });
    expect(member.status).toBe(403);
    expect(member.body.code).toBe('not_authorized');

    const unknown = await owner.post('/admin/api/models/accounts/000000000000000000000000/reveal').set(XHR).send({ field: 'api_token', password: OWNER.password });
    expect(unknown.status).toBe(404);

    const res = await reveal(owner, { field: 'api_token', password: OWNER.password });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ value: ACCOUNT.api_token });

    // A field the model keeps out of its own queries is read too
    const unselected = await reveal(owner, { field: 'recovery_code', password: OWNER.password });
    expect(unselected.body).toEqual({ value: ACCOUNT.recovery_code });

    const feed = await owner.get('/admin/api/app/feed').query({ section: 'data' });
    const entries = feed.body.activities.filter(activity => activity.type === 'reveal');
    expect(entries.map(entry => entry.fields[0]).sort()).toEqual(['api_token', 'recovery_code']);
    expect(entries[0]).toMatchObject({ model_slug: 'accounts', item_ids: [db.id] });
    expect(JSON.stringify(feed.body)).not.toContain(ACCOUNT.api_token);
  });
});

describe('confirming without a password', () => {
  let db;

  beforeAll(async () => {
    db = await startSequelize();
  });

  afterAll(async () => {
    await db.stop();
  });

  test('an admin who signs in with an emailed code confirms with a new code', async () => {
    const sent = [];
    const { app, admin } = createApp({
      models: db.models,
      modelSettings: MODEL_SETTINGS,
      mailer: async message => {
        sent.push(message);
      },
      users: [{ email: 'code@example.com', role: 'admin', emailCode: true }]
    });
    await admin.backdesk.ready;
    // The email leaves after the answer: wait for it
    const askCode = async agent => {
      const before = sent.length;
      await agent.post('/admin/api/auth/code').set(XHR).send({ email: 'code@example.com' });
      for (let i = 0; i < 200 && sent.length === before; i++) {
        await new Promise(resolve => setTimeout(resolve, 10));
      }
      return sent[sent.length - 1].text.match(/\b\d{6}\b/)[0];
    };

    const agent = request.agent(app);
    const signedIn = await agent.post('/admin/api/auth/login').set(XHR).send({ email: 'code@example.com', code: await askCode(agent) });
    expect(signedIn.status).toBe(200);
    expect((await agent.get('/admin/api/app/bootstrap')).body.confirm_with).toBe('code');

    const reveal = body => agent.post(`/admin/api/models/accounts/${db.id}/reveal`).set(XHR).send({ field: 'api_token', ...body });
    expect((await reveal({ code: '000000' })).body.code).toBe('invalid_confirmation');
    expect((await reveal({ password: 'anything' })).body.code).toBe('invalid_confirmation');

    const code = await askCode(agent);
    const res = await reveal({ code });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ value: ACCOUNT.api_token });
    // A code works once
    expect((await reveal({ code })).status).toBe(403);
  });
});

describe('dates the ORM writes itself', () => {
  let sequelize;
  let Note;
  let id;

  beforeAll(async () => {
    sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false });
    Note = sequelize.define('Note', { title: DataTypes.STRING, written_on: DataTypes.DATE }, { tableName: 'notes', updatedAt: 'modified_at' });
    await sequelize.sync();
    id = String((await Note.create({ title: 'Hello' })).id);
  });

  afterAll(async () => {
    await sequelize.close();
  });

  const levelsOf = async agent => {
    const model = (await agent.get('/admin/api/app/bootstrap')).body.models.find(m => m.slug === 'notes');
    return Object.fromEntries(model.properties.map(property => [property.path, property.access || 'write']));
  };

  test('createdAt and updatedAt are shown and never written, an ordinary date stays editable', async () => {
    const { app, admin } = createApp({ models: [{ model: Note, slug: 'notes' }] });
    const owner = await setupOwner(app, admin);
    expect(await levelsOf(owner)).toEqual({ id: 'write', title: 'write', written_on: 'write', createdAt: 'read', modified_at: 'read' });

    const refused = await owner.put(`/admin/api/models/notes/${id}`).set(XHR).send({ data: { createdAt: '2001-01-01T00:00:00Z' } });
    expect(refused.status).toBe(403);
    const allowed = await owner.put(`/admin/api/models/notes/${id}`).set(XHR).send({ data: { written_on: '2001-01-01T00:00:00Z' } });
    expect(allowed.status).toBe(200);
  });

  test('the configuration can open them again', async () => {
    const { app, admin } = createApp({
      models: [{ model: Note, slug: 'notes' }],
      modelSettings: { notes: { fields: [{ name: 'createdAt', access: 'write' }] } }
    });
    const owner = await setupOwner(app, admin);
    expect(await levelsOf(owner)).toMatchObject({ createdAt: 'write', modified_at: 'read' });
  });

  test('Mongoose: the names the schema gives to its timestamps', () => {
    const connector = require('../src/connectors/mongoose');
    const Plain = mongoose.model('ManagedPlain', new mongoose.Schema({ title: String, createdAt: Date }));
    const Stamped = mongoose.model('ManagedStamped', new mongoose.Schema({ title: String }, { timestamps: true }));
    const Renamed = mongoose.model('ManagedRenamed', new mongoose.Schema({ title: String }, { timestamps: { createdAt: 'born_at', updatedAt: false } }));
    const api = connector({ models: [] });
    // A date field that only looks like a timestamp is an ordinary field
    expect(api.getManagedFields(Plain)).toEqual([]);
    expect(api.getManagedFields(Stamped)).toEqual(['createdAt', 'updatedAt']);
    expect(api.getManagedFields(Renamed)).toEqual(['born_at']);
  });
});
