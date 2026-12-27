// What Backdesk shows of the models: the segments (saved filters written in code) and the business actions.
// Same shape as the legacy Adminmate configuration: { slug, model, options, segments, actions }
const { Op } = require('sequelize');

const DAY = 24 * 3600 * 1000;
const dateOnly = date => date.toISOString().slice(0, 10);
const daysFromNow = days => new Date(Date.now() + days * DAY);

const plural = (count, word, words = `${word}s`) => `${count} ${count > 1 ? words : word}`;

module.exports = db => {
  // Updates the selected items, then reloads the page with a message
  const updateItems = (model, values, message) => async (attrs, success, error) => {
    try {
      await model.update(typeof values === 'function' ? values(attrs) : values, { where: { id: attrs.ids } });
      success({ message: typeof message === 'function' ? message(attrs) : message, reload: true });
    }
    catch(e) {
      error({ message: e.message });
    }
  };

  // Asks for some fields first (form of the app), then runs the handler with them in attrs.data (the app sends an
  // empty object before the form is filled)
  const withForm = (form, handler) => (attrs, success, error) => {
    if (form.fields.some(field => !attrs.data || [undefined, null, ''].includes(attrs.data[field.name]))) {
      return error({ form });
    }
    return handler(attrs, success, error);
  };

  // Segments with dates are computed at each request (getter)
  return [
    {
      slug: 'companies',
      model: db.companies,
      options: { canCreate: true, canUpdate: true, canDelete: true },
      segments: [
        {
          label: 'Trials ending this week',
          code: 'trials_ending',
          get query() {
            return { status: 'trialing', trial_ends_on: { [Op.lte]: dateOnly(daysFromNow(7)) } };
          }
        },
        { label: 'Past due', code: 'past_due', query: { status: 'past_due' } },
        { label: 'Enterprise', code: 'enterprise', query: { plan: 'enterprise', status: { [Op.ne]: 'churned' } } },
        { label: 'Free plan', code: 'free', query: { plan: 'free' } },
        { label: 'Churned', code: 'churned', query: { status: 'churned' } }
      ],
      actions: [
        {
          label: 'Extend the trial',
          code: 'extend_trial',
          target: ['item'],
          filter: company => company.status === 'trialing',
          handler: withForm(
            {
              title: 'Extend the trial',
              submitLabel: 'Extend',
              fields: [{ name: 'days', label: 'Days to add', type: 'number', required: true, defaultValue: 14 }]
            },
            async (attrs, success, error) => {
              try {
                const days = Math.max(1, Math.min(90, parseInt(attrs.data.days, 10) || 14));
                const company = await db.companies.findByPk(attrs.ids[0]);
                if (!company) {
                  return error({ message: 'Company not found' });
                }
                const from = company.trial_ends_on ? new Date(company.trial_ends_on) : new Date();
                const values = { trial_ends_on: dateOnly(new Date(from.getTime() + days * DAY)) };
                return updateItems(db.companies, values, `Trial extended by ${plural(days, 'day')}`)(attrs, success, error);
              }
              catch(e) {
                return error({ message: e.message });
              }
            }
          )
        },
        {
          label: 'Mark as verified',
          code: 'mark_verified',
          target: ['item', 'bulk'],
          filter: company => !company.is_verified,
          handler: updateItems(db.companies, { is_verified: true }, attrs => `${plural(attrs.ids.length, 'company', 'companies')} marked as verified`)
        }
      ]
    },
    {
      slug: 'users',
      model: db.users,
      options: { canCreate: true, canUpdate: true, canDelete: true },
      segments: [
        { label: 'Owners & admins', code: 'admins', query: { role: { [Op.in]: ['owner', 'admin'] } } },
        {
          label: 'Inactive for 30 days',
          code: 'inactive',
          get query() {
            return { is_active: true, last_seen_at: { [Op.lt]: daysFromNow(-30) } };
          }
        },
        { label: 'Without 2FA', code: 'without_2fa', query: { has_2fa: false, is_active: true } }
      ],
      actions: [
        {
          label: 'Deactivate',
          code: 'deactivate',
          target: ['item', 'bulk'],
          filter: user => user.is_active,
          handler: updateItems(db.users, { is_active: false }, attrs => `${plural(attrs.ids.length, 'user')} deactivated`)
        },
        {
          label: 'Reset two-factor authentication',
          code: 'reset_2fa',
          target: ['item'],
          filter: user => user.has_2fa,
          handler: updateItems(db.users, { has_2fa: false }, 'Two-factor authentication reset: the user will set it up again at the next login')
        }
      ]
    },
    {
      slug: 'subscriptions',
      model: db.subscriptions,
      options: { canCreate: true, canUpdate: true, canDelete: false },
      segments: [
        { label: 'Yearly', code: 'yearly', query: { billing_cycle: 'yearly', status: { [Op.ne]: 'canceled' } } },
        {
          label: 'Renewing this week',
          code: 'renewing',
          get query() {
            return { status: { [Op.ne]: 'canceled' }, renews_on: { [Op.between]: [dateOnly(new Date()), dateOnly(daysFromNow(7))] } };
          }
        },
        { label: 'Canceled', code: 'canceled', query: { status: 'canceled' } }
      ],
      actions: [
        {
          label: 'Cancel the subscription',
          code: 'cancel',
          target: ['item'],
          filter: subscription => subscription.status !== 'canceled',
          handler: withForm(
            {
              title: 'Cancel the subscription',
              submitLabel: 'Cancel the subscription',
              fields: [{
                name: 'reason',
                label: 'Reason',
                type: 'select',
                required: true,
                options: [
                  { value: 'too_expensive', label: 'Too expensive' },
                  { value: 'missing_features', label: 'Missing features' },
                  { value: 'switched_to_competitor', label: 'Switched to a competitor' },
                  { value: 'company_closed', label: 'Company closed' },
                  { value: 'other', label: 'Other' }
                ]
              }]
            },
            async (attrs, success, error) => {
              try {
                const subscription = await db.subscriptions.findByPk(attrs.ids[0]);
                if (!subscription) {
                  return error({ message: 'Subscription not found' });
                }
                await db.companies.update({ status: 'churned', mrr: 0 }, { where: { id: subscription.company_id } });
                const values = { status: 'canceled', canceled_at: new Date(), cancel_reason: attrs.data.reason };
                return updateItems(db.subscriptions, values, 'Subscription canceled')(attrs, success, error);
              }
              catch(e) {
                return error({ message: e.message });
              }
            }
          )
        }
      ]
    },
    {
      slug: 'invoices',
      model: db.invoices,
      options: { canCreate: true, canUpdate: true, canDelete: false },
      segments: [
        { label: 'Unpaid', code: 'unpaid', query: { status: { [Op.in]: ['open', 'past_due'] } } },
        { label: 'Past due', code: 'past_due', query: { status: 'past_due' } },
        { label: 'Over $5,000', code: 'large', query: { total: { [Op.gt]: 500000 } } },
        { label: 'Refunded', code: 'refunded', query: { status: 'refunded' } }
      ],
      actions: [
        {
          label: 'Refund',
          code: 'refund',
          target: ['item'],
          filter: invoice => invoice.status === 'paid',
          handler: withForm(
            {
              title: 'Refund the invoice',
              submitLabel: 'Refund',
              fields: [{
                name: 'reason',
                label: 'Reason',
                type: 'select',
                required: true,
                options: [
                  { value: 'requested_by_customer', label: 'Requested by the customer' },
                  { value: 'duplicate', label: 'Duplicate payment' },
                  { value: 'seats_removed', label: 'Seats removed' },
                  { value: 'service_issue', label: 'Service issue' }
                ]
              }]
            },
            updateItems(db.invoices, { status: 'refunded' }, 'Invoice refunded')
          )
        },
        {
          label: 'Send a payment reminder',
          code: 'send_reminder',
          target: ['item', 'bulk'],
          filter: invoice => ['open', 'past_due'].includes(invoice.status),
          // Nothing is sent from the demo
          handler: (attrs, success) => success({ message: `${plural(attrs.ids.length, 'payment reminder')} sent` })
        }
      ]
    },
    {
      slug: 'tickets',
      model: db.tickets,
      options: { canCreate: true, canUpdate: true, canDelete: true },
      segments: [
        { label: 'Open', code: 'open', query: { status: { [Op.in]: ['open', 'pending'] } } },
        { label: 'Urgent', code: 'urgent', query: { priority: { [Op.in]: ['urgent', 'high'] }, status: { [Op.ne]: 'solved' } } },
        { label: 'Unhappy customers', code: 'unhappy', query: { satisfaction: { [Op.lte]: 2 } } }
      ],
      actions: [
        {
          label: 'Resolve',
          code: 'resolve',
          target: ['item', 'bulk'],
          filter: ticket => ticket.status !== 'solved',
          handler: updateItems(db.tickets, () => ({ status: 'solved', solved_at: new Date() }), attrs => `${plural(attrs.ids.length, 'ticket')} resolved`)
        },
        {
          label: 'Escalate',
          code: 'escalate',
          target: ['item'],
          filter: ticket => ticket.status !== 'solved' && ticket.priority !== 'urgent',
          handler: updateItems(db.tickets, { priority: 'urgent' }, 'Ticket escalated to urgent')
        }
      ]
    }
  ];
};
