const fs = require('fs');
const os = require('os');
const path = require('path');
const { Sequelize } = require('sequelize');
const backdesk = require('../index');
const standalone = require('../src/standalone');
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
