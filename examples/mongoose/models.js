// A small shop: customers, products, orders, invoices and support tickets.
const mongoose = require('mongoose');

const { Schema } = mongoose;

const Customer = mongoose.model('Customer', new Schema({
  firstname: { type: String, required: true },
  lastname: { type: String, required: true },
  email: { type: String, required: true },
  company: String,
  country: String,
  plan: { type: String, enum: ['free', 'starter', 'business'], default: 'free' },
  is_vip: { type: Boolean, default: false },
  lifetime_value: { type: Number, default: 0 },
  signed_up_at: { type: Date, default: Date.now }
}));

const Product = mongoose.model('Product', new Schema({
  name: { type: String, required: true },
  sku: { type: String, required: true },
  category: { type: String, enum: ['hardware', 'software', 'service'], required: true },
  price: { type: Number, required: true },
  stock: { type: Number, default: 0 },
  is_active: { type: Boolean, default: true }
}));

const Order = mongoose.model('Order', new Schema({
  reference: { type: String, required: true },
  customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  quantity: { type: Number, default: 1 },
  total: { type: Number, required: true },
  status: { type: String, enum: ['pending', 'paid', 'shipped', 'refunded'], default: 'pending' },
  shipped_at: Date,
  created_at: { type: Date, default: Date.now }
}));

const Invoice = mongoose.model('Invoice', new Schema({
  number: { type: String, required: true },
  order: { type: Schema.Types.ObjectId, ref: 'Order', required: true },
  customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
  amount: { type: Number, required: true },
  status: { type: String, enum: ['draft', 'sent', 'paid', 'void'], default: 'sent' },
  due_at: Date,
  paid_at: Date,
  created_at: { type: Date, default: Date.now }
}));

const Ticket = mongoose.model('Ticket', new Schema({
  subject: { type: String, required: true },
  customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
  priority: { type: String, enum: ['low', 'normal', 'high'], default: 'normal' },
  status: { type: String, enum: ['open', 'pending', 'closed'], default: 'open' },
  created_at: { type: Date, default: Date.now }
}));

module.exports = { Customer, Product, Order, Invoice, Ticket };
