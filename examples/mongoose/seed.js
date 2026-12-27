// A few hundred deterministic rows (same data at each boot).
const { Customer, Product, Order, Invoice, Ticket } = require('./models');

// Small seeded generator: no dependency, reproducible data
let seed = 42;
const random = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const pick = list => list[Math.floor(random() * list.length)];
const between = (min, max) => Math.floor(random() * (max - min + 1)) + min;
const daysAgo = days => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

const FIRSTNAMES = ['Ada', 'Linus', 'Grace', 'Alan', 'Margaret', 'Dennis', 'Barbara', 'Ken', 'Radia', 'Tim', 'Hedy', 'Edsger', 'Joan', 'Niklaus', 'Frances', 'Donald'];
const LASTNAMES = ['Moreau', 'Jensen', 'Okafor', 'Tanaka', 'Rossi', 'Novak', 'Garcia', 'Schmidt', 'Dubois', 'Kowalski', 'Silva', 'Andersson', 'Murphy', 'Haddad', 'Petrov', 'Nguyen'];
const COMPANIES = ['Northwind', 'Acme', 'Globex', 'Initech', 'Umbrella', 'Hooli', 'Stark Industries', 'Wayne Enterprises', 'Soylent', 'Vandelay'];
const COUNTRIES = ['FR', 'US', 'DE', 'ES', 'GB', 'IT', 'CA', 'NL', 'SE', 'JP'];
const PRODUCTS = [
  ['Mechanical keyboard', 'hardware', 129], ['4K monitor', 'hardware', 449], ['USB-C dock', 'hardware', 89],
  ['Webcam', 'hardware', 69], ['Standing desk', 'hardware', 599], ['Noise cancelling headset', 'hardware', 249],
  ['Team plan (yearly)', 'software', 948], ['Starter plan (yearly)', 'software', 228], ['Backup add-on', 'software', 60],
  ['SSO add-on', 'software', 300], ['Onboarding session', 'service', 450], ['Priority support', 'service', 1200],
  ['Data migration', 'service', 900], ['Security audit', 'service', 2500], ['Custom integration', 'service', 3200]
];
const SUBJECTS = ['Cannot log in', 'Invoice is wrong', 'Where is my order?', 'Feature request', 'Refund request', 'Change of billing address', 'API rate limit', 'Bug in the export'];

const run = async () => {
  const customers = await Customer.insertMany(Array.from({ length: 120 }, (value, index) => {
    const firstname = pick(FIRSTNAMES);
    const lastname = pick(LASTNAMES);
    return {
      firstname,
      lastname,
      email: `${firstname}.${lastname}.${index}@example.com`.toLowerCase(),
      company: pick(COMPANIES),
      country: pick(COUNTRIES),
      plan: pick(['free', 'free', 'starter', 'starter', 'business']),
      is_vip: random() < 0.12,
      lifetime_value: 0,
      signed_up_at: daysAgo(between(1, 720))
    };
  }));

  const products = await Product.insertMany(PRODUCTS.map(([name, category, price], index) => ({
    name,
    sku: `SKU-${String(index + 1).padStart(4, '0')}`,
    category,
    price,
    stock: category === 'hardware' ? between(0, 250) : 0,
    is_active: random() > 0.1
  })));

  const orders = await Order.insertMany(Array.from({ length: 300 }, (value, index) => {
    const product = pick(products);
    const quantity = between(1, 4);
    const status = pick(['pending', 'paid', 'paid', 'shipped', 'shipped', 'refunded']);
    const createdAt = daysAgo(between(0, 365));
    return {
      reference: `ORD-${String(1000 + index)}`,
      customer: pick(customers)._id,
      product: product._id,
      quantity,
      total: product.price * quantity,
      status,
      shipped_at: status === 'shipped' ? new Date(createdAt.getTime() + 2 * 24 * 60 * 60 * 1000) : undefined,
      created_at: createdAt
    };
  }));

  const billable = orders.filter(order => order.status !== 'pending');
  await Invoice.insertMany(billable.map((order, index) => {
    const paid = order.status === 'paid' || order.status === 'shipped';
    return {
      number: `INV-${String(5000 + index)}`,
      order: order._id,
      customer: order.customer,
      amount: order.total,
      status: order.status === 'refunded' ? 'void' : (paid ? 'paid' : 'sent'),
      due_at: new Date(order.created_at.getTime() + 30 * 24 * 60 * 60 * 1000),
      paid_at: paid ? new Date(order.created_at.getTime() + 3 * 24 * 60 * 60 * 1000) : undefined,
      created_at: order.created_at
    };
  }));

  // Lifetime value = what each customer paid
  const totals = new Map();
  billable.forEach(order => {
    if (order.status !== 'refunded') {
      totals.set(String(order.customer), (totals.get(String(order.customer)) || 0) + order.total);
    }
  });
  await Customer.bulkWrite(Array.from(totals.entries()).map(([id, total]) => ({
    updateOne: { filter: { _id: id }, update: { $set: { lifetime_value: total } } }
  })));

  await Ticket.insertMany(Array.from({ length: 60 }, () => ({
    subject: pick(SUBJECTS),
    customer: pick(customers)._id,
    priority: pick(['low', 'normal', 'normal', 'high']),
    status: pick(['open', 'open', 'pending', 'closed']),
    created_at: daysAgo(between(0, 90))
  })));

  return {
    customers: customers.length,
    products: products.length,
    orders: orders.length,
    invoices: billable.length,
    tickets: 60
  };
};

module.exports = run;
