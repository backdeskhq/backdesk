const fs = require('fs');
const os = require('os');
const path = require('path');
const { Sequelize } = require('sequelize');
const backdesk = require('../index');
const standalone = require('../src/standalone');
const { readType } = require('../src/direct');
const { XHR, OWNER, createApp, setupOwner, request } = require('./helpers');

// The `database` option: no model of the host, the tables are read from the database.
// A schema close to what Prisma writes: text keys its client generates, `updatedAt` without a default,
// a foreign key, a table of its migrations and a table without a primary key.
const file = path.join(os.tmpdir(), `backdesk-direct-${process.pid}.sqlite`);
const url = `sqlite:${file}`;

const SCHEMA = [
  'CREATE TABLE "User" ("id" TEXT PRIMARY KEY, "email" VARCHAR(191) NOT NULL UNIQUE, "name" TEXT, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" DATETIME NOT NULL)',
  'CREATE TABLE "Post" ("id" INTEGER PRIMARY KEY AUTOINCREMENT, "title" VARCHAR(191) NOT NULL, "published" BOOLEAN NOT NULL DEFAULT false, "authorId" TEXT NOT NULL REFERENCES "User"("id"))',
  'CREATE TABLE "logs" ("line" TEXT)',
  'CREATE TABLE "_prisma_migrations" ("id" VARCHAR(36) PRIMARY KEY)'
];

let app;
let admin;
let owner;

beforeAll(async () => {
  fs.rmSync(file, { force: true });
  const sequelize = new Sequelize(url, { logging: false });
  for (const statement of SCHEMA) {
    await sequelize.query(statement);
  }
  await sequelize.close();

  ({ app, admin } = createApp({ database: url }));
  owner = await setupOwner(app, admin);
});

afterAll(async () => {
  await admin.backdesk.close();
  fs.rmSync(file, { force: true });
});

describe('direct connection', () => {
  test('reads the tables, their keys and their references', async () => {
    const res = await owner.get('/admin/api/app/bootstrap');
    expect(res.status).toBe(200);
    expect(res.body.app.database).toBe('sqlite');
    // Neither the table without a key, nor the tables of a tool, nor its own
    expect(res.body.models.map(model => model.slug)).toEqual(['post', 'user']);

    const post = res.body.models.find(model => model.slug === 'post');
    expect(post.primaryKeys).toEqual(['id']);
    expect(post.properties.find(property => property.path === 'authorId')).toMatchObject({ type: 'String', required: true, ref: 'User' });
    // A column the database fills is not asked for
    expect(post.properties.find(property => property.path === 'published').required).toBeUndefined();

    const user = res.body.models.find(model => model.slug === 'user');
    expect(user.properties.find(property => property.path === 'id').required).toBeUndefined();
    expect(user.properties.find(property => property.path === 'updatedAt')).toMatchObject({ type: 'Date', access: 'read' });
    expect(user.relationships).toEqual([{ model_slug: 'post', slug: 'post_authorId', ref_field: 'authorId' }]);
  });

  test('writes what the ORM of the app would have written: the key and the dates', async () => {
    const created = await owner.post('/admin/api/models/user/create').set(XHR).send({ data: { email: 'ada@example.com', name: 'Ada' } });
    expect(created.status).toBe(200);
    const id = created.body.data.id;
    expect(id).toMatch(/^[0-9a-f-]{36}$/);

    const before = (await owner.get(`/admin/api/models/user/${id}`)).body.data;
    expect(before.updatedAt).toBe(before.createdAt);

    const post = await owner.post('/admin/api/models/post/create').set(XHR).send({ data: { title: 'Hello', authorId: id } });
    expect(post.status).toBe(200);
    const list = await owner.get('/admin/api/models/post');
    expect(list.body.data).toEqual([{ id: post.body.data.id, title: 'Hello', published: false, authorId: { type: 'ref', id, label: 'Ada' } }]);

    await new Promise(resolve => setTimeout(resolve, 20));
    const updated = await owner.put(`/admin/api/models/user/${id}`).set(XHR).send({ data: { name: 'Ada L.' } });
    expect(updated.status).toBe(200);
    const after = (await owner.get(`/admin/api/models/user/${id}`)).body.data;
    expect(after.name).toBe('Ada L.');
    expect(new Date(after.updatedAt).getTime()).toBeGreaterThan(new Date(before.updatedAt).getTime());

    // The constraints of the database still apply
    const orphan = await owner.post('/admin/api/models/post/create').set(XHR).send({ data: { title: 'Orphan', authorId: 'nobody' } });
    expect(orphan.status).toBe(403);
  });

  test('takes a slug, segments and rights per table', async () => {
    const tableOptions = {
      Post: { slug: 'articles', segments: [{ label: 'Published', code: 'published', query: { published: true } }], options: { canDelete: false } }
    };
    const { app: other, admin: otherAdmin } = createApp({ database: { url, tableOptions } });
    const agent = await setupOwner(other, otherAdmin);
    const articles = (await agent.get('/admin/api/app/bootstrap')).body.models.find(model => model.slug === 'articles');
    expect(articles.segments).toEqual([{ label: 'Published', code: 'published' }]);
    expect(articles.perm_ui.can_delete).toBe(false);
    const list = await agent.get('/admin/api/models/articles').query({ segment: JSON.stringify({ type: 'code', data: 'published' }) });
    expect(list.status).toBe(200);
    expect(list.body.data).toEqual([]);
    await otherAdmin.backdesk.close();
  });

  test('refuses "models" and "database" together, and a database that cannot be read', async () => {
    expect(() => backdesk({ database: url, models: [] })).toThrow('either "models" or "database"');
    expect(() => backdesk({ database: { tables: ['User'] } })).toThrow('connection URL');

    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    const { app: broken, admin: brokenAdmin } = createApp({ database: { url, tables: ['Nope'] } });
    expect(await brokenAdmin.backdesk.ready).toBe(false);
    expect(error.mock.calls[0][1]).toContain('no table named "Nope"');
    const res = await request(broken).get('/admin/api/app/bootstrap');
    expect(res.status).toBe(503);
    await brokenAdmin.backdesk.close();
    error.mockRestore();
  });
});

describe('column types', () => {
  // What `describeTable()` reports, per database -> the Sequelize data type the panel works with
  const key = (type, dialect, extra = {}) => {
    const read = readType({ type, ...extra }, dialect);
    return read === null ? null : read.key;
  };

  test.each([
    // PostgreSQL
    ['postgres', 'INTEGER', 'INTEGER'],
    ['postgres', 'BIGINT', 'BIGINT'],
    ['postgres', 'CHARACTER VARYING(255)', 'STRING'],
    ['postgres', 'TEXT', 'STRING'],
    ['postgres', 'BOOLEAN', 'BOOLEAN'],
    ['postgres', 'NUMERIC', 'DECIMAL'],
    ['postgres', 'DOUBLE PRECISION', 'DOUBLE'],
    ['postgres', 'REAL', 'FLOAT'],
    ['postgres', 'UUID', 'UUID'],
    ['postgres', 'JSONB', 'JSONB'],
    ['postgres', 'JSON', 'JSON'],
    ['postgres', 'TIMESTAMP WITHOUT TIME ZONE', 'DATE'],
    ['postgres', 'TIMESTAMP WITH TIME ZONE', 'DATE'],
    ['postgres', 'DATE', 'DATEONLY'],
    ['postgres', 'TIME WITHOUT TIME ZONE', 'TIME'],
    ['postgres', 'BYTEA', null],
    // An unknown type (citext, a geometry…) is shown as text
    ['postgres', 'USER-DEFINED', 'STRING'],
    // MySQL
    ['mysql', 'INT', 'INTEGER'],
    ['mysql', 'INT UNSIGNED', 'INTEGER'],
    ['mysql', 'BIGINT', 'BIGINT'],
    ['mysql', 'TINYINT(1)', 'BOOLEAN'],
    ['mysql', 'TINYINT', 'INTEGER'],
    ['mysql', 'VARCHAR(191)', 'STRING'],
    ['mysql', 'CHAR(36)', 'STRING'],
    ['mysql', 'TEXT', 'TEXT'],
    ['mysql', 'LONGTEXT', 'TEXT'],
    ['mysql', 'DECIMAL(10,2)', 'DECIMAL'],
    ['mysql', 'DOUBLE', 'DOUBLE'],
    ['mysql', 'FLOAT', 'FLOAT'],
    ['mysql', 'DATETIME(3)', 'DATE'],
    ['mysql', 'TIMESTAMP', 'DATE'],
    ['mysql', 'DATE', 'DATEONLY'],
    ['mysql', 'TIME', 'TIME'],
    ['mysql', 'JSON', 'JSON'],
    ['mysql', 'LONGBLOB', null],
    ['mysql', 'VARBINARY(16)', null],
    // SQLite keeps the type as it was declared
    ['sqlite', 'INTEGER', 'INTEGER'],
    ['sqlite', 'TEXT', 'STRING'],
    ['sqlite', 'VARCHAR(255)', 'STRING'],
    ['sqlite', 'DATETIME', 'DATE'],
    ['sqlite', 'BOOLEAN', 'BOOLEAN'],
    ['sqlite', 'NUMERIC(10,2)', 'DECIMAL'],
    ['sqlite', 'REAL', 'FLOAT'],
    ['sqlite', 'JSONB', 'JSON'],
    ['sqlite', 'BLOB', null]
  ])('%s %s -> %s', (dialect, type, expected) => {
    expect(key(type, dialect)).toBe(expected);
  });

  test('reads the values of an enum, the element of an array and the length of a type', () => {
    expect(readType({ type: 'USER-DEFINED', special: ['free', 'pro'] }, 'postgres')).toEqual({ key: 'ENUM', values: ['free', 'pro'] });
    expect(readType({ type: "ENUM('free','it''s pro')" }, 'mysql')).toEqual({ key: 'ENUM', values: ['free', "it's pro"] });
    expect(readType({ type: 'ARRAY' }, 'postgres', '_int4')).toMatchObject({ key: 'ARRAY', element: 'INTEGER' });
    expect(readType({ type: 'ARRAY' }, 'postgres', '_citext')).toMatchObject({ key: 'ARRAY', element: 'TEXT' });
    expect(readType({ type: 'VARCHAR(30)' }, 'mysql')).toMatchObject({ key: 'STRING', length: 30 });
    expect(readType({ type: 'DATETIME(3)' }, 'mysql')).toMatchObject({ key: 'DATE', length: 3 });
  });
});

// BACKDESK_TEST_DB=postgres://… (or mysql://…): what differs from one database to the other, on a real server
const realUrl = process.env.BACKDESK_TEST_DB || '';
const realDialect = realUrl.startsWith('postgres') ? 'postgres' : (realUrl.startsWith('mysql') ? 'mysql' : null);
const onRealDatabase = realDialect ? describe : describe.skip;

onRealDatabase(`direct connection on ${realDialect || 'a real database'}`, () => {
  const isPostgres = realDialect === 'postgres';
  const quote = name => (isPostgres ? `"${name}"` : `\`${name}\``);
  const USER = 'bd_direct_user';
  const POST = 'bd_direct_post';
  const ROLE = 'bd_direct_role';
  let sequelize;
  let real;
  let agent;

  const drop = async () => {
    await sequelize.query(`DROP TABLE IF EXISTS ${quote(POST)}`);
    await sequelize.query(`DROP TABLE IF EXISTS ${quote(USER)}`);
    if (isPostgres) {
      await sequelize.query(`DROP TYPE IF EXISTS ${quote(ROLE)}`);
    }
  };

  beforeAll(async () => {
    sequelize = new Sequelize(realUrl, { logging: false });
    await drop();
    const stamp = isPostgres ? 'TIMESTAMP(3)' : 'DATETIME(3)';
    const now = isPostgres ? 'CURRENT_TIMESTAMP' : 'CURRENT_TIMESTAMP(3)';
    if (isPostgres) {
      await sequelize.query(`CREATE TYPE ${quote(ROLE)} AS ENUM ('USER', 'ADMIN')`);
    }
    await sequelize.query(`CREATE TABLE ${quote(USER)} (
      ${quote('id')} ${isPostgres ? 'TEXT' : 'VARCHAR(191)'} PRIMARY KEY,
      ${quote('email')} VARCHAR(191) NOT NULL UNIQUE,
      ${quote('role')} ${isPostgres ? quote(ROLE) : "ENUM('USER', 'ADMIN')"} NOT NULL DEFAULT 'USER',
      ${quote('meta')} ${isPostgres ? 'JSONB' : 'JSON'},
      ${isPostgres ? `${quote('tags')} TEXT[], ${quote('scores')} INTEGER[],` : ''}
      ${quote('createdAt')} ${stamp} NOT NULL DEFAULT ${now},
      ${quote('updatedAt')} ${stamp} NOT NULL
    )`);
    await sequelize.query(`CREATE TABLE ${quote(POST)} (
      ${quote('id')} ${isPostgres ? 'SERIAL' : 'INT AUTO_INCREMENT'} PRIMARY KEY,
      ${quote('title')} VARCHAR(191) NOT NULL,
      ${quote('price')} DECIMAL(10,2),
      ${quote('authorId')} ${isPostgres ? 'TEXT' : 'VARCHAR(191)'} NOT NULL,
      FOREIGN KEY (${quote('authorId')}) REFERENCES ${quote(USER)}(${quote('id')})
    )`);
    // Written by the app itself, as Prisma does: a UTC time in a column without a time zone
    await sequelize.query(`INSERT INTO ${quote(USER)} (${quote('id')}, ${quote('email')}, ${quote('createdAt')}, ${quote('updatedAt')}) VALUES ('seeded', 'seeded@example.com', '2026-01-02 03:04:05.678', '2026-01-02 03:04:05.678')`);

    const created = createApp({ database: { url: realUrl, tables: [USER, POST] }, store: backdesk.memoryStore() });
    real = created.admin;
    agent = await setupOwner(created.app, real);
  });

  afterAll(async () => {
    await real.backdesk.close();
    await drop();
    await sequelize.close();
  });

  test('reads enums, arrays, keys and references', async () => {
    const models = (await agent.get('/admin/api/app/bootstrap')).body.models;
    const user = models.find(model => model.slug === USER);
    const property = path => user.properties.find(entry => entry.path === path);
    expect(property('role')).toMatchObject({ type: 'String', enum: ['USER', 'ADMIN'] });
    expect(property('role').required).toBeUndefined();
    expect(property('meta').type).toBe('JSON');
    if (isPostgres) {
      expect(property('tags').type).toBe('ArrayOfString');
      expect(property('scores').type).toBe('ArrayOfNumber');
    }
    const post = models.find(model => model.slug === POST);
    expect(post.properties.find(entry => entry.path === 'authorId')).toMatchObject({ required: true, ref: USER });
    // The database counts the key: not asked for
    expect(post.properties.find(entry => entry.path === 'id').required).toBeUndefined();
  });

  // A date read in the time zone of the machine instead of UTC only shows on a machine that is not in UTC:
  // run with TZ=Asia/Tokyo to be sure (TZ=Asia/Tokyo BACKDESK_TEST_DB=… npx jest test/direct.test.js)
  test('reads and writes the dates as UTC, to the millisecond', async () => {
    const seeded = (await agent.get(`/admin/api/models/${USER}/seeded`)).body.data;
    expect(seeded.createdAt).toBe('2026-01-02T03:04:05.678Z');

    const before = Date.now();
    const created = await agent.post(`/admin/api/models/${USER}/create`).set(XHR)
      .send({ data: { email: 'ada@example.com', meta: { plan: 'pro' }, ...(isPostgres ? { tags: ['a', 'b'], scores: [1, 2] } : {}) } });
    expect(created.status).toBe(200);
    const id = created.body.data.id;
    expect(id).toMatch(/^[0-9a-f-]{36}$/);

    const read = (await agent.get(`/admin/api/models/${USER}/${id}`)).body.data;
    expect(read).toMatchObject({ role: 'USER', meta: { plan: 'pro' }, ...(isPostgres ? { tags: ['a', 'b'], scores: [1, 2] } : {}) });
    // The same instant the database holds, not shifted by the time zone of the machine
    expect(Math.abs(new Date(read.createdAt).getTime() - before)).toBeLessThan(60 * 1000);
    const [[row]] = await sequelize.query(`SELECT CAST(${quote('createdAt')} AS CHAR(30)) AS raw_value FROM ${quote(USER)} WHERE ${quote('id')} = '${id}'`);
    expect(`${String(row.raw_value).trim().replace(' ', 'T')}Z`).toBe(read.createdAt);

    // A filter on a day finds the row the app wrote at 03:04 UTC
    const filters = JSON.stringify({ operator: 'and', list: [{ field: 'createdAt', operator: 'is_before', value: '2026-01-02T03:05:00.000Z' }] });
    const found = await agent.get(`/admin/api/models/${USER}`).query({ filters });
    expect(found.body.data.map(user => user.id)).toEqual(['seeded']);
  });

  test('writes through the keys and the constraints of the database', async () => {
    const post = await agent.post(`/admin/api/models/${POST}/create`).set(XHR).send({ data: { title: 'Hello', price: 12.5, authorId: 'seeded' } });
    expect(post.status).toBe(200);
    expect(post.body.data.id).toEqual(expect.any(Number));
    const list = (await agent.get(`/admin/api/models/${POST}`)).body.data;
    expect(list[0].authorId).toEqual({ type: 'ref', id: 'seeded', label: 'seeded@example.com' });

    const orphan = await agent.post(`/admin/api/models/${POST}/create`).set(XHR).send({ data: { title: 'Orphan', authorId: 'nobody' } });
    expect(orphan.status).toBe(403);
    const duplicate = await agent.post(`/admin/api/models/${USER}/create`).set(XHR).send({ data: { email: 'seeded@example.com' } });
    expect(duplicate.status).toBe(403);
  });
});

describe('backdesk.web', () => {
  test('answers a Request with a Response: the page, its files, a session and a write', async () => {
    const admin = backdesk.web({ database: url, basePath: '/admin', silent: true, users: [{ ...OWNER, role: 'admin' }] });
    const json = { ...XHR, 'Content-Type': 'application/json' };
    try {
      const page = await admin(new Request('http://localhost/admin'));
      expect(page.status).toBe(200);
      expect(page.headers.get('content-type')).toContain('text/html');

      const login = await admin(new Request('http://localhost/admin/api/auth/login', {
        method: 'POST', headers: json, body: JSON.stringify({ email: OWNER.email, password: OWNER.password })
      }));
      expect(login.status).toBe(200);
      const cookie = login.headers.getSetCookie().map(entry => entry.split(';')[0]).join('; ');
      expect(login.headers.getSetCookie()[0]).toContain('Path=/admin');

      const created = await admin(new Request('http://localhost/admin/api/models/user/create', {
        method: 'POST', headers: { ...json, cookie }, body: JSON.stringify({ data: { email: 'web@example.com' } })
      }));
      expect(created.status).toBe(200);
      const list = await admin(new Request('http://localhost/admin/api/models/user?search=web%40', { headers: { cookie } }));
      expect((await list.json()).data.map(user => user.email)).toEqual(['web@example.com']);

      expect((await admin(new Request('http://localhost/admin/api/models/user'))).status).toBe(401);
      expect((await admin(new Request('http://localhost/elsewhere'))).status).toBe(404);
    }
    finally {
      await admin.backdesk.close();
    }
  });
});

describe('npx backdesk start', () => {
  test('serves the panel at the root, from the environment', async () => {
    const env = { DATABASE_URL: url, BACKDESK_ADMIN_EMAIL: OWNER.email, BACKDESK_ADMIN_PASSWORD: OWNER.password, PORT: '0' };
    const log = jest.spyOn(console, 'log').mockImplementation(() => {});
    const { server, url: address, admin: standaloneAdmin } = await standalone.start({ env, cwd: os.tmpdir() });
    log.mockRestore();
    try {
      const agent = request.agent(address);
      expect((await agent.get('/')).status).toBe(200);
      const login = await agent.post('/api/auth/login').set(XHR).send({ email: OWNER.email, password: OWNER.password });
      expect(login.status).toBe(200);
      const res = await agent.get('/api/models/post');
      expect(res.status).toBe(200);
    }
    finally {
      await new Promise(resolve => server.close(resolve));
      await standaloneAdmin.backdesk.close();
    }
  });
});
