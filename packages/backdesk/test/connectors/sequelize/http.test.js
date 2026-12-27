// The handlers behind a real Express app, the way a browser calls them: query string, JSON headers
const express = require('express');
const request = require('supertest');
const { createContext, filters, rule } = require('./setup');

let ctx;
let app;

beforeAll(async () => {
  ctx = await createContext();
  app = express();
  app.use(express.json());
  app.get('/models/:model', ctx.api.modelGetAll);
  app.get('/models/:model/autocomplete', ctx.api.modelGetAutocomplete);
  app.get('/models/:model/refs', ctx.api.modelGetRefs);
  app.post('/models/:model/create', ctx.api.modelPostOne);
  app.get('/models/:model/:id', ctx.api.modelGetOne);
  app.put('/models/:model/:id', ctx.api.modelPutOne);
  app.delete('/models/:model', ctx.api.modelDeleteSome);
});

afterAll(async () => {
  await ctx.sequelize.close();
});

describe('behind Express', () => {
  it('lists with the sort, the filters and the segment of the query string', async () => {
    const response = await request(app)
      .get('/models/invoices')
      .query({
        'rows': 25,
        'order[0][0]': 'total',
        'order[0][1]': 'DESC',
        'search': 'inv',
        'filters': JSON.stringify(filters([rule('status', 'is_not', 'void')]))
      })
      .set('AM-Model-Fields', JSON.stringify(['number', 'total', 'customerId']))
      .set('AM-Ref-Fields', JSON.stringify({ customers: 'name' }))
      .set('AM-Inline-Actions', JSON.stringify([]));

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(6);
    expect(response.body.pagination).toEqual({ current: 1, count: 1, rows_per_page: 25 });
    expect(response.body.data[0]).toEqual({ id: 4, number: 'INV-004', total: 7000, customerId: { type: 'ref', id: 2, label: 'Globex' } });
    expect(response.body.data.map(item => item.total)).toEqual([7000, 5000, 2000, 1000, 500, 300]);
  });

  it('applies a segment and answers 403 on an invalid filter', async () => {
    const segment = await request(app).get('/models/customers').query({ segment: JSON.stringify({ type: 'code', data: 'paying' }) });
    expect(segment.body.count).toBe(3);

    const invalid = await request(app).get('/models/customers').query({ filters: JSON.stringify(filters([rule('nope', 'is', 1)])) });
    expect(invalid.status).toBe(403);
    expect(invalid.body).toEqual({ message: 'Invalid filter field "nope"' });
  });

  it('autocompletes and returns the labels of references', async () => {
    const autocomplete = await request(app)
      .get('/models/customers/autocomplete')
      .query({ s: 'glob' })
      .set('AM-Ref-Fields', JSON.stringify({ customers: 'name' }));
    expect(autocomplete.body).toEqual({ data: [{ label: 'Globex', value: 2 }] });

    const refs = await request(app)
      .get('/models/customers/refs?ids[]=2&ids[]=1')
      .set('AM-Ref-Fields', JSON.stringify({ customers: 'name' }));
    expect(refs.body).toEqual({ data: [{ value: '2', label: 'Globex' }, { value: '1', label: 'Acme Corp' }] });
  });

  it('creates, reads, updates and deletes an item', async () => {
    const created = await request(app).post('/models/customers/create').send({ data: { name: 'Hooli', plan: 'pro' } });
    expect(created.status).toBe(200);
    const id = created.body.data.id;

    const read = await request(app).get(`/models/customers/${id}`).set('AM-Model-Fields', JSON.stringify(['name', 'plan']));
    expect(read.body).toEqual({ data: { id, name: 'Hooli', plan: 'pro' } });

    const updated = await request(app).put(`/models/customers/${id}`).send({ data: { plan: 'enterprise' } });
    expect(updated.body).toEqual({ data: { plan: 'enterprise' } });

    const deleted = await request(app).delete('/models/customers').send({ ids: [id] });
    expect(deleted.body).toEqual({ deletedCount: 1 });

    const gone = await request(app).get(`/models/customers/${id}`);
    expect(gone.status).toBe(403);
  });
});
