const fs = require('fs');
const path = require('path');

const fixtures = require('./fixtures');
const { XHR, OWNER, createApp, setupOwner, request } = require('./helpers');
const locales = require('../src/locales');
const { check, listLanguages } = require('../../ui/scripts/check-i18n.cjs');

// The interface is translated in the UI (packages/ui/src/i18n). The server knows the languages,
// stores the one each user chose and writes its emails in it.

describe('translations of the interface', () => {
  test('every text of the UI has its translation in every language, and none is left behind', () => {
    expect(check().problems).toEqual([]);
  });

  test('the server and the UI know the same languages', () => {
    const source = fs.readFileSync(path.join(__dirname, '..', '..', 'ui', 'src', 'i18n', 'index.js'), 'utf8');
    const codes = Array.from(source.matchAll(/^\s*\{? ?code: "(\w+)",/gm)).map(match => match[1]);
    expect(codes).toEqual(locales.LOCALES);
    // English is the text of the code itself: every other language has its dictionary
    expect(['en', ...listLanguages()].sort()).toEqual(locales.LOCALES.slice().sort());
  });
});

describe('language of a user', () => {
  let db;

  beforeAll(async () => {
    db = await fixtures.start();
  });

  afterAll(async () => {
    await db.stop();
  });

  test('the account keeps the language; without one, the `locale` option, then the browser', async () => {
    const { app, admin } = createApp({ models: db.models, locale: 'fr' });
    const owner = await setupOwner(app, admin);

    expect((await request(app).get('/admin/api/auth/status')).body.locale).toBe('fr');
    expect((await owner.get('/admin/api/app/bootstrap')).body.locale).toEqual({ user: null, default: 'fr' });

    const saved = await owner.put('/admin/api/app/account').set(XHR).send({ locale: 'en' });
    expect(saved.status).toBe(200);
    expect(saved.body.locale).toBe('en');
    expect((await owner.get('/admin/api/app/bootstrap')).body.locale).toEqual({ user: 'en', default: 'fr' });

    const unknown = await owner.put('/admin/api/app/account').set(XHR).send({ locale: 'xx' });
    expect(unknown.status).toBe(400);

    // Back to automatic
    expect((await owner.put('/admin/api/app/account').set(XHR).send({ locale: null })).body.locale).toBeNull();
    expect((await owner.get('/admin/api/app/bootstrap')).body.locale).toEqual({ user: null, default: 'fr' });
  });

  test('an unknown `locale` option is ignored: the browser decides', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const { app, admin } = createApp({ models: db.models, locale: 'klingon' });
    await admin.backdesk.ready;
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"locale" option'));
    warn.mockRestore();
    expect((await request(app).get('/admin/api/auth/status')).body.locale).toBeNull();
  });

  test('the sign-in code is emailed in the language of the panel', async () => {
    const sent = [];
    const { app, admin } = createApp({
      models: db.models,
      locale: 'fr',
      mailer: async message => {
        sent.push(message);
      },
      users: [{ ...OWNER, role: 'admin' }, { email: 'code@example.com', role: 'member', emailCode: true }]
    });
    await admin.backdesk.ready;
    await request(app).post('/admin/api/auth/code').set(XHR).send({ email: 'code@example.com' });
    for (let i = 0; i < 200 && !sent.length; i++) {
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    expect(sent[0].locale).toBe('fr');
    expect(sent[0].subject).toMatch(/^\d{6} est votre code de connexion à /);
    expect(sent[0].text).toContain('Il est valable 10 minutes');
  });
});
