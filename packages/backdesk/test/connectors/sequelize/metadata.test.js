const fs = require('fs');
const path = require('path');
const { createContext } = require('./setup');
const pjson = require('../../../package.json');

let ctx;

beforeAll(async () => {
  ctx = await createContext();
});

afterAll(async () => {
  await ctx.sequelize.close();
});

describe('connector interface', () => {
  it('exposes the same keys as the Mongoose connector (minus the agent store)', () => {
    expect(Object.keys(ctx.api).sort()).toEqual([
      'getAppConfig',
      'getManagedFields',
      'getModelPrimaryKeys',
      'getModelProperties',
      'getModelRealname',
      'getModelRelationships',
      'getModelStorage',
      'getModelWhereClause',
      'getUnselectedFields',
      'modelAggregate',
      'modelDeleteSome',
      'modelGetAll',
      'modelGetAutocomplete',
      'modelGetIn',
      'modelGetOne',
      'modelGetRefs',
      'modelPostOne',
      'modelPutOne',
      'rawQuery'
    ]);
  });

  it('returns the app config', () => {
    expect(ctx.api.getAppConfig()).toEqual({ package: 'backdesk', version: pjson.version, database: expect.stringMatching(/^(sqlite|postgresql|mysql)$/) });
  });

  it('never requires the ORM nor a database driver', () => {
    const root = path.resolve(__dirname, '../../../src/connectors/sequelize');
    const files = [];
    const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).forEach(entry => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      }
      else if (entry.name.endsWith('.js')) {
        files.push(full);
      }
    });
    walk(root);

    expect(files.length).toBeGreaterThan(10);
    files.forEach(file => {
      const content = fs.readFileSync(file, 'utf8');
      expect(content).not.toMatch(/require\(\s*['"](sequelize|pg|pg-hstore|mysql2|mariadb|sqlite3|tedious)['"]\s*\)/);
      expect(content).not.toMatch(/\beval\(/);
    });
  });
});

describe('model properties', () => {
  it('lists the properties with their type, the primary key first', () => {
    const properties = ctx.api.getModelProperties(ctx.db.Customer);
    expect(properties).toEqual([
      { path: 'id', type: 'Number' },
      { path: 'name', type: 'String', required: true },
      { path: 'email', type: 'String' },
      { path: 'plan', type: 'String', default: 'free', enum: ['free', 'pro', 'enterprise'] },
      { path: 'mrr', type: 'Number' },
      { path: 'isVerified', type: 'Boolean' },
      { path: 'signupDate', type: 'Date' },
      { path: 'trialEndsOn', type: 'DateOnly' },
      { path: 'notes', type: 'String', multiline: true },
      { path: 'metadata', type: 'JSON' },
      { path: 'lat', type: 'Number' },
      { path: 'lng', type: 'Number' },
      { path: 'displayName', type: 'VIRTUAL' }
    ]);
  });

  it('gives the references by model name, with or without a foreign key constraint', () => {
    const invoiceRef = ctx.api.getModelProperties(ctx.db.Invoice).find(p => p.path === 'customerId');
    expect(invoiceRef).toEqual({ path: 'customerId', type: 'Number', ref: 'Customer' });

    const membershipRef = ctx.api.getModelProperties(ctx.db.Membership).find(p => p.path === 'customerId');
    expect(membershipRef.ref).toBe('Customer');
  });

  it('returns the real name of a model', () => {
    expect(ctx.api.getModelRealname(ctx.db.Customer)).toBe('Customer');
    expect(ctx.api.getModelRealname(ctx.db.Invoice)).toBe('Invoice');
  });
});

describe('relationships', () => {
  it('lists the models referencing a model', () => {
    const relationships = ctx.api.getModelRelationships(ctx.db.Customer);
    expect(relationships.map(({ model_slug, slug, ref_field }) => ({ model_slug, slug, ref_field }))).toEqual([
      { model_slug: 'invoices', slug: 'invoices_customerId', ref_field: 'customerId' },
      { model_slug: 'memberships', slug: 'memberships_customerId', ref_field: 'customerId' }
    ]);
    expect(relationships[0].model).toBe(ctx.db.Invoice);
  });

  it('returns nothing for a model nobody references', () => {
    expect(ctx.api.getModelRelationships(ctx.db.Invoice)).toEqual([]);
  });
});

describe('primary keys', () => {
  const { Op } = require('sequelize');

  it('returns the primary keys, composite included', () => {
    expect(ctx.api.getModelPrimaryKeys(ctx.db.Customer)).toEqual(['id']);
    expect(ctx.api.getModelPrimaryKeys(ctx.db.Membership)).toEqual(['customerId', 'code']);
    // By slug too
    expect(ctx.api.getModelPrimaryKeys('memberships')).toEqual(['customerId', 'code']);
  });

  it('builds the where clause of a list of ids', () => {
    expect(ctx.api.getModelWhereClause(ctx.db.Customer, ['1', '2'])).toEqual({ id: ['1', '2'] });
  });

  it('builds the where clause of composite ids', () => {
    expect(ctx.api.getModelWhereClause(ctx.db.Membership, ['1|gold'])).toEqual({ customerId: '1', code: 'gold' });

    const several = ctx.api.getModelWhereClause(ctx.db.Membership, ['1|gold', '3|a%20b%2Fc']);
    expect(several[Op.or]).toEqual([
      { customerId: '1', code: 'gold' },
      { customerId: '3', code: 'a b/c' }
    ]);
  });

  it('rejects an invalid composite id and ignores ids that are not scalars', () => {
    expect(() => ctx.api.getModelWhereClause(ctx.db.Membership, ['1'])).toThrow('Invalid composite key');
    expect(ctx.api.getModelWhereClause(ctx.db.Customer, ['1', { id: 2 }, null])).toEqual({ id: ['1'] });
  });

  it('gives a where clause usable by an action handler', async () => {
    const whereClause = ctx.api.getModelWhereClause(ctx.db.Membership, ['1|gold', '2|gold']);
    const items = await ctx.db.Membership.findAll({ where: whereClause });
    expect(items.map(item => item.label)).toEqual(['Gold member', 'Gold member']);
  });
});
