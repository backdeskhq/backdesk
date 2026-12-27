// Backdesk demo: Express + Mongoose on an in-memory MongoDB. Zero setup:
//
//   node examples/mongoose/server.js
//
// The data lives in memory: it is seeded again at each boot. Sign in with admin@demo.test / demo-shop.
const express = require('express');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const backdesk = require('backdesk');

const { Customer, Product, Order, Invoice, Ticket } = require('./models');
const seed = require('./seed');

const PORT = process.env.PORT || 3051;
const PUBLIC_URL = `http://localhost:${PORT}/admin`;

const start = async () => {
  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri('backdesk_demo'));

  const counts = await seed();
  console.log('Seeded:', Object.keys(counts).map(key => `${counts[key]} ${key}`).join(', '));

  const app = express();

  app.use('/admin', backdesk({
    name: 'Demo shop',
    // Optional: the absolute URL of the mount point, for the MCP URL shown to the admins
    publicUrl: PUBLIC_URL,
    // Who can sign in, the same in every environment. In a real app: password: process.env.ADMIN_PASSWORD
    users: [
      { email: 'admin@demo.test', role: 'admin', password: process.env.DEMO_PASSWORD || 'demo-shop' }
    ],
    models: [
      {
        model: Customer,
        slug: 'customers',
        // A segment = a saved query, shown as a tab above the list
        segments: [
          { label: 'VIP customers', code: 'vip', query: { is_vip: true } },
          { label: 'Business plan', code: 'business', query: { plan: 'business' } }
        ]
      },
      { model: Product, slug: 'products' },
      {
        model: Order,
        slug: 'orders',
        segments: [
          { label: 'Waiting for payment', code: 'pending', query: { status: 'pending' } }
        ],
        // A custom action = a business operation, run from the list or from an item
        actions: [
          {
            label: 'Mark as shipped',
            code: 'mark_as_shipped',
            target: ['item', 'bulk'],
            // Only offered on paid orders
            filter: order => order.status === 'paid',
            // An AI agent may propose it; a human approves it in Backdesk ('none' = no approval)
            approval: 'required',
            handler: async (attrs, success, error) => {
              const result = await Order.updateMany(
                { _id: { $in: attrs.ids }, status: 'paid' },
                { $set: { status: 'shipped', shipped_at: new Date() } }
              );
              if (!result.modifiedCount) {
                return error({ message: 'Only paid orders can be shipped' });
              }
              success({ message: `${result.modifiedCount} order(s) marked as shipped`, reload: true });
            }
          }
        ]
      },
      { model: Invoice, slug: 'invoices', options: { canDelete: false } },
      Ticket // a raw model works too: its slug is "ticket"
    ]
  }));

  app.get('/', (req, res) => {
    res.redirect('/admin');
  });

  app.listen(PORT, () => {
    console.log(`Demo shop listening on http://localhost:${PORT} (admin: ${PUBLIC_URL})`);
  });
};

start().catch(e => {
  console.error(e);
  process.exit(1);
});
