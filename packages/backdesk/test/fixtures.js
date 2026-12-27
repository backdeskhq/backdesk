// A tiny shop on an in-memory MongoDB, for the tests that go through the data API.
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const { Schema } = mongoose;

const start = async () => {
  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri('backdesk_test'));

  const Customer = mongoose.model('Customer', new Schema({
    name: { type: String, required: true },
    email: String,
    plan: { type: String, enum: ['free', 'pro'], default: 'free' },
    is_vip: { type: Boolean, default: false },
    credit: { type: Number, default: 0 },
    notes: String
  }));

  const Order = mongoose.model('Order', new Schema({
    reference: { type: String, required: true },
    customer: { type: Schema.Types.ObjectId, ref: 'Customer' },
    total: { type: Number, default: 0 },
    status: { type: String, enum: ['pending', 'paid', 'shipped'], default: 'pending' },
    created_at: { type: Date, default: Date.now }
  }));

  const Secret = mongoose.model('Secret', new Schema({
    label: String,
    value: String
  }));

  const customers = await Customer.insertMany([
    { name: 'Ada Lovelace', email: 'ada@example.com', plan: 'pro', is_vip: true, credit: 120 },
    { name: 'Alan Turing', email: 'alan@example.com', plan: 'free', credit: 10 },
    { name: 'Grace Hopper', email: 'grace@example.com', plan: 'pro', credit: 70 }
  ]);

  const orders = await Order.insertMany([
    { reference: 'ORD-1', customer: customers[0]._id, total: 100, status: 'paid' },
    { reference: 'ORD-2', customer: customers[0]._id, total: 50, status: 'pending' },
    { reference: 'ORD-3', customer: customers[1]._id, total: 30, status: 'paid' },
    { reference: 'ORD-4', customer: customers[2]._id, total: 20, status: 'shipped' }
  ]);

  await Secret.create({ label: 'api key', value: 'top-secret-value' });

  const shipped = [];

  const models = [
    {
      model: Customer,
      slug: 'customers',
      segments: [
        { label: 'VIP', code: 'vip', query: { is_vip: true } },
        { label: 'Pro plan', code: 'pro', query: { plan: 'pro' } }
      ]
    },
    {
      model: Order,
      slug: 'orders',
      actions: [
        {
          label: 'Ship',
          code: 'ship',
          target: ['item', 'bulk'],
          filter: order => order.status === 'paid',
          handler: async (attrs, success, error) => {
            const result = await Order.updateMany({ _id: { $in: attrs.ids }, status: 'paid' }, { $set: { status: 'shipped' } });
            if (!result.modifiedCount) {
              return error({ message: 'Nothing to ship' });
            }
            shipped.push({ ids: attrs.ids, agent: attrs.agent || null, user: attrs.user || null });
            success({ message: 'Shipped', reload: true });
          }
        },
        {
          label: 'Ping',
          code: 'ping',
          target: 'item',
          approval: 'none',
          handler: (attrs, success) => {
            success({ message: 'pong' });
          }
        }
      ]
    },
    { model: Secret, slug: 'secrets', options: { canDelete: false } }
  ];

  const stop = async () => {
    await mongoose.disconnect();
    await mongo.stop();
  };

  return { mongo, models, Customer, Order, Secret, customers, orders, shipped, stop };
};

module.exports = { start };
