// Data of the demo: Orvana, a fictional project management SaaS, with 18 months of customers, subscriptions,
// invoices, users and support tickets. Generated when demo.sqlite is missing, always the same (seeded random) and
// ending today; at each start the dates are moved forward by the days elapsed since, so that the charts stay alive.
const SEED = 20261026;
const HISTORY_DAYS = 540;
const CHUNK_SIZE = 400;

// Random -------------------------------------------------------------------------------------------------------------

// mulberry32: a small seeded generator, so that every run gives the same data
let state = SEED;
const random = () => {
  state = (state + 0x6D2B79F5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const between = (min, max) => Math.floor(random() * (max - min + 1)) + min;
const chance = probability => random() < probability;
const pick = list => list[Math.floor(random() * list.length)];
// weighted({ a: 3, b: 1 }) returns "a" 3 times out of 4
const weighted = weights => {
  const entries = Object.entries(weights);
  let r = random() * entries.reduce((sum, [, weight]) => sum + weight, 0);
  for (const [value, weight] of entries) {
    r -= weight;
    if (r < 0) {
      return value;
    }
  }
  return entries[entries.length - 1][0];
};
const poisson = lambda => {
  const limit = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= random();
  } while (p > limit);
  return k - 1;
};
// Exponential delay, for response times and activity
const exponential = mean => -Math.log(1 - random()) * mean;
const shuffle = list => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

// Dates --------------------------------------------------------------------------------------------------------------

const DAY = 24 * 3600 * 1000;

const addDays = (date, days) => new Date(date.getTime() + days * DAY);
const addHours = (date, hours) => new Date(date.getTime() + hours * 3600 * 1000);
const addMonths = (date, months) => {
  const result = new Date(date);
  result.setUTCMonth(result.getUTCMonth() + months);
  return result;
};
const dateOnly = date => date.toISOString().slice(0, 10);
// During the working hours (UTC), most of the time
const workingTime = day => addHours(day, between(7, 19) + random());
const isWeekend = date => [0, 6].includes(date.getUTCDay());
const minDate = (a, b) => (a < b ? a : b);

// Reference data -----------------------------------------------------------------------------------------------------

// Customers by country: weight, VAT rate, SEPA debit available, cities [name, lat, lng]
const COUNTRIES = {
  'United States': { weight: 34, vat: 0, sepa: false, cities: [['New York', 40.71, -74.01], ['San Francisco', 37.77, -122.42], ['Austin', 30.27, -97.74], ['Chicago', 41.88, -87.63], ['Boston', 42.36, -71.06], ['Seattle', 47.61, -122.33], ['Los Angeles', 34.05, -118.24], ['Denver', 39.74, -104.99], ['Miami', 25.76, -80.19], ['Atlanta', 33.75, -84.39]] },
  'France': { weight: 12, vat: 20, sepa: true, cities: [['Paris', 48.86, 2.35], ['Lyon', 45.76, 4.84], ['Bordeaux', 44.84, -0.58], ['Nantes', 47.22, -1.55], ['Lille', 50.63, 3.06], ['Toulouse', 43.6, 1.44]] },
  'United Kingdom': { weight: 10, vat: 20, sepa: false, cities: [['London', 51.51, -0.13], ['Manchester', 53.48, -2.24], ['Edinburgh', 55.95, -3.19], ['Bristol', 51.45, -2.59]] },
  'Germany': { weight: 9, vat: 19, sepa: true, cities: [['Berlin', 52.52, 13.4], ['Munich', 48.14, 11.58], ['Hamburg', 53.55, 9.99], ['Cologne', 50.94, 6.96]] },
  'Canada': { weight: 6, vat: 0, sepa: false, cities: [['Toronto', 43.65, -79.38], ['Montreal', 45.5, -73.57], ['Vancouver', 49.28, -123.12]] },
  'Netherlands': { weight: 4, vat: 21, sepa: true, cities: [['Amsterdam', 52.37, 4.9], ['Rotterdam', 51.92, 4.48], ['Utrecht', 52.09, 5.12]] },
  'Spain': { weight: 4, vat: 21, sepa: true, cities: [['Madrid', 40.42, -3.7], ['Barcelona', 41.39, 2.17], ['Valencia', 39.47, -0.38]] },
  'Australia': { weight: 4, vat: 10, sepa: false, cities: [['Sydney', -33.87, 151.21], ['Melbourne', -37.81, 144.96], ['Brisbane', -27.47, 153.03]] },
  'Brazil': { weight: 3, vat: 0, sepa: false, cities: [['São Paulo', -23.55, -46.63], ['Rio de Janeiro', -22.91, -43.17]] },
  'Sweden': { weight: 2, vat: 25, sepa: true, cities: [['Stockholm', 59.33, 18.07], ['Gothenburg', 57.71, 11.97]] },
  'Ireland': { weight: 2, vat: 23, sepa: true, cities: [['Dublin', 53.35, -6.26], ['Cork', 51.9, -8.47]] },
  'Belgium': { weight: 2, vat: 21, sepa: true, cities: [['Brussels', 50.85, 4.35], ['Antwerp', 51.22, 4.4]] },
  'Switzerland': { weight: 2, vat: 8, sepa: false, cities: [['Zurich', 47.38, 8.54], ['Geneva', 46.2, 6.14]] },
  'Japan': { weight: 2, vat: 10, sepa: false, cities: [['Tokyo', 35.68, 139.69], ['Osaka', 34.69, 135.5]] },
  'Singapore': { weight: 2, vat: 9, sepa: false, cities: [['Singapore', 1.35, 103.82]] },
  'India': { weight: 2, vat: 0, sepa: false, cities: [['Bangalore', 12.97, 77.59], ['Mumbai', 19.08, 72.88]] }
};

// Company names: an evocative first part and a word of the industry ("Brightfield Health", "Cedarline Freight")
const NAME_STARTS = ['Blue', 'North', 'Bright', 'Silver', 'Clear', 'Swift', 'Pine', 'Harbor', 'Summit', 'Maple', 'Lumen', 'Atlas', 'Nova', 'Cedar', 'River', 'Stone', 'Iron', 'Golden', 'Crest', 'Echo', 'Vertex', 'Orbit', 'Kite', 'Beacon', 'Willow', 'Granite', 'Copper', 'Sky', 'Coral', 'Fern', 'Polar', 'Sage', 'Lark', 'Tidal', 'Meadow', 'Ember', 'Juniper', 'Oak', 'Birch', 'Aspen'];
const NAME_ENDS = ['field', 'line', 'gate', 'bridge', 'wave', 'path', 'light', 'point', 'stone', 'brook', 'ridge', 'wind', 'haven', 'works', 'peak', ''];
const INDUSTRY_WORDS = {
  'Software': ['Labs', 'Systems', 'Cloud', 'Software', 'Technologies', 'Digital'],
  'Fintech': ['Pay', 'Capital', 'Ledger', 'Finance', 'Money'],
  'Healthcare': ['Health', 'Care', 'Medical', 'Clinics', 'Bio'],
  'E-commerce': ['Goods', 'Supply', 'Market', 'Store', 'Brands'],
  'Education': ['Learning', 'Academy', 'Schools', 'Education'],
  'Media': ['Media', 'Studio', 'Press', 'Films', 'Creative'],
  'Logistics': ['Freight', 'Logistics', 'Transport', 'Fleet', 'Shipping'],
  'Real estate': ['Properties', 'Homes', 'Realty', 'Estates'],
  'Consulting': ['Partners', 'Advisory', 'Group', 'Consulting'],
  'Nonprofit': ['Foundation', 'Alliance', 'Trust', 'Initiative']
};
const INDUSTRIES = { 'Software': 24, 'E-commerce': 12, 'Consulting': 11, 'Media': 10, 'Fintech': 9, 'Healthcare': 8, 'Education': 8, 'Logistics': 7, 'Real estate': 6, 'Nonprofit': 5 };
const SIZES = { '1-10': 30, '11-50': 35, '51-200': 20, '201-1000': 11, '1000+': 4 };
const SIZE_SEATS = { '1-10': [2, 8], '11-50': [6, 30], '51-200': [15, 70], '201-1000': [40, 150], '1000+': [80, 240] };

// Price of a seat per month, in cents (yearly billing: 20% off)
const SEAT_PRICES = { starter: 1200, pro: 2400, enterprise: 4500 };
const MONTHLY_CHURN = { starter: 0.035, pro: 0.022, enterprise: 0.01 };
const CANCEL_REASONS = { too_expensive: 30, missing_features: 25, switched_to_competitor: 20, company_closed: 15, other: 10 };
const SOURCES = { organic: 30, google_ads: 22, referral: 16, linkedin: 12, product_hunt: 8, partner: 7, newsletter: 5 };
const INTEGRATIONS = ['slack', 'google_calendar', 'github', 'figma', 'zapier', 'microsoft_teams', 'jira', 'hubspot'];
const JOB_TITLES = ['Project Manager', 'Product Manager', 'Software Engineer', 'Designer', 'Marketing Manager', 'Operations Manager', 'Account Executive', 'Customer Success Manager', 'Head of Product', 'CTO', 'COO', 'Office Manager', 'Data Analyst', 'Content Writer', 'HR Manager', 'Engineering Manager'];

const FIRSTNAMES = ['Emma', 'Liam', 'Olivia', 'Noah', 'Ava', 'Lucas', 'Sofia', 'Mason', 'Isabella', 'Ethan', 'Mia', 'Hugo', 'Chloé', 'Léa', 'Louis', 'Camille', 'Jules', 'Manon', 'Oliver', 'Amelia', 'Harry', 'Isla', 'George', 'Freya', 'Lukas', 'Hannah', 'Felix', 'Lena', 'Jonas', 'Marie', 'Daan', 'Sanne', 'Pablo', 'Lucía', 'Mateo', 'Carmen', 'Jack', 'Charlotte', 'Rafael', 'Beatriz', 'Erik', 'Astrid', 'Conor', 'Aoife', 'Yuki', 'Haruto', 'Wei', 'Priya', 'Arjun', 'Ananya', 'Daniel', 'Sarah', 'David', 'Laura', 'James', 'Emily', 'Michael', 'Julia', 'Thomas', 'Anna', 'Nina', 'Marco', 'Elena', 'Omar', 'Leila', 'Ivan', 'Zoe', 'Ben', 'Clara', 'Adam'];
const LASTNAMES = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Miller', 'Davis', 'Wilson', 'Anderson', 'Taylor', 'Martin', 'Bernard', 'Dubois', 'Laurent', 'Moreau', 'Lefebvre', 'Evans', 'Walker', 'Hughes', 'Clarke', 'Müller', 'Schmidt', 'Fischer', 'Weber', 'Wagner', 'de Vries', 'Jansen', 'Bakker', 'García', 'Fernández', 'López', 'Martínez', 'Silva', 'Santos', 'Oliveira', 'Lindqvist', 'Johansson', 'Murphy', 'Kelly', 'Peeters', 'Keller', 'Tanaka', 'Sato', 'Tan', 'Lim', 'Sharma', 'Patel', 'Nguyen', 'Kim', 'Chen', 'Cohen', 'Rossi', 'Novak', 'Hansen', 'Campbell', 'Mitchell', 'Roberts', 'Turner', 'Parker', 'Collins'];

// Support tickets of a project management tool, by category: [subject, body]
const TICKETS = {
  bug: [
    ['Gantt view does not load for large projects', 'Our main project has about 2,000 tasks and the Gantt view keeps spinning. The list and board views work fine. It started this week.'],
    ['Notifications are sent twice', 'Since yesterday everyone in the team receives every email notification twice. We did not change any setting.'],
    ['CSV export drops the custom fields', 'When we export a project to CSV, the custom fields columns are empty although they are filled in the app.'],
    ['Mobile app crashes when uploading a file', 'The iOS app closes as soon as we attach a photo to a task. Version installed from the App Store last week.'],
    ['Due dates shifted by one day', 'Some due dates appear one day earlier for our colleagues in another time zone. Could it be a time zone issue?'],
    ['Search does not find archived tasks', 'We need to find old tasks but the search only returns the active ones, even with the "include archived" filter.'],
    ['Recurring tasks are not created anymore', 'Our weekly recurring tasks were not created this Monday. Nothing changed on our side.'],
    ['Drag and drop broken in Safari', 'Moving cards between columns of the board does not work in Safari 18. It works in Chrome.']
  ],
  billing: [
    ['VAT number missing on our invoices', 'Our accounting team needs our VAT number on every invoice. Could you add it and send us the corrected invoices of this year?'],
    ['Charged twice this month', 'We see two charges for the same period on our card statement. Could you check and refund the duplicate?'],
    ['Switch to yearly billing', 'We would like to move to yearly billing to get the discount. How is the remaining month handled?'],
    ['Update the card on file', 'Our company card expired, the finance team would like to update it without losing the workspace.'],
    ['Refund for unused seats', 'We removed 12 seats last month after a reorganization. Can we get a prorated refund?'],
    ['Can we pay by bank transfer?', 'Our procurement process requires paying by bank transfer with a purchase order number on the invoice.'],
    ['Wrong billing address', 'The invoices still show our old office address, we moved in the spring. Can you update past invoices too?']
  ],
  account: [
    ['Transfer the ownership of the workspace', 'Our founder is leaving the company, we need to transfer the workspace ownership to our COO.'],
    ['Remove a former employee', 'A former employee still appears as the owner of several projects. How do we reassign them before removing the account?'],
    ['Reset two-factor authentication', 'One of our admins lost their phone and cannot log in anymore because of 2FA.'],
    ['Merge two workspaces', 'Two teams created separate workspaces. Can you merge them into one and keep the history?'],
    ['Change the workspace URL', 'We rebranded and would like the workspace URL to match the new company name.'],
    ['Delete our data (GDPR request)', 'Following the end of our contract, we ask for the deletion of all our data. Please confirm once done.']
  ],
  integration: [
    ['Slack notifications stopped', 'We stopped receiving task updates in our Slack channels three days ago. Reconnecting the integration did not help.'],
    ['Set up SSO with Okta', 'We would like to enforce SSO through Okta for all our members. Is SAML available on our plan?'],
    ['Google Calendar sync is delayed', 'Due dates take several hours to appear in Google Calendar, sometimes they never show up.'],
    ['API rate limit too low for our sync', 'Our nightly sync with our ERP hits the API rate limit after a few minutes. Can the limit be raised?'],
    ['Webhook payload missing the assignee', 'The task.updated webhook does not contain the assignee anymore, which breaks our automation.'],
    ['Jira import fails at 80%', 'Importing our Jira project fails at 80% with an "unexpected error" message, every time.'],
    ['Zapier trigger not firing', 'The "New task" trigger in Zapier stopped firing for tasks created from templates.']
  ],
  feature_request: [
    ['Custom fields on subtasks', 'We use custom fields a lot and would need them on subtasks too, for our estimations.'],
    ['Dark mode in the mobile app', 'Half of the team works late and asks for a dark mode in the mobile app, like on the web.'],
    ['Dependencies between projects', 'We run several projects in parallel and need dependencies between tasks of different projects.'],
    ['Time tracking report per client', 'We bill our clients by the hour, a time tracking report grouped by client would save us hours.'],
    ['Read-only guest access', 'We would like to invite our clients as guests who can only read and comment, without editing tasks.'],
    ['Bulk edit due dates', 'When a project slips, we need to move all due dates by a week in one go.']
  ]
};
const TICKET_TAGS = {
  bug: ['gantt', 'notifications', 'export', 'mobile', 'timezone', 'search', 'recurring', 'safari'],
  billing: ['invoice', 'vat', 'refund', 'payment', 'yearly'],
  account: ['ownership', '2fa', 'gdpr', 'workspace'],
  integration: ['slack', 'sso', 'google_calendar', 'api', 'webhooks', 'jira', 'zapier'],
  feature_request: ['roadmap', 'mobile', 'reporting', 'permissions']
};

const slugify = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const initials = text => text.split(/[\s-]+/).filter(Boolean).slice(0, 2).map(word => word[0].toUpperCase()).join('');
const hue = text => [...text].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 360, 7);

// Logos and avatars: the initials on a colored background, as an SVG data URL (no file, no other server)
const picture = (kind, text) => {
  const radius = kind === 'avatars' ? 32 : 12;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">` +
    `<rect width="64" height="64" rx="${radius}" fill="hsl(${hue(text)},55%,45%)"/>` +
    `<text x="32" y="33" font-family="Arial,sans-serif" font-size="26" font-weight="600" fill="#fff" text-anchor="middle" dominant-baseline="central">${initials(text)}</text>` +
    `</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

// Generation ---------------------------------------------------------------------------------------------------------

const generate = () => {
  state = SEED;

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const now = new Date(Math.min(today.getTime() + 17 * 3600 * 1000, Date.now()));
  const startOfHistory = new Date(today.getTime() - HISTORY_DAYS * DAY);

  // Companies, subscriptions and invoices
  const companyNames = shuffle(NAME_STARTS.flatMap(start => NAME_ENDS.map(end => start + end)));
  const companies = [];
  const subscriptions = [];
  const invoices = [];

  // Until today included
  for (let day = 0; day <= HISTORY_DAYS; day++) {
    const date = addDays(startOfHistory, day);
    // Growth: from about 0.6 to 1.9 signups a day, fewer on weekends
    const rate = (0.6 + 1.3 * Math.pow(day / HISTORY_DAYS, 1.2)) * (isWeekend(date) ? 0.4 : 1);

    for (let i = poisson(rate); i > 0; i--) {
      const industry = weighted(INDUSTRIES);
      const countryName = weighted(Object.fromEntries(Object.entries(COUNTRIES).map(([name, c]) => [name, c.weight])));
      const country = COUNTRIES[countryName];
      const [city, lat, lng] = pick(country.cities);
      const size = weighted(SIZES);
      const name = `${companyNames[companies.length % companyNames.length]} ${pick(INDUSTRY_WORDS[industry])}`;
      const createdAt = minDate(workingTime(date), now);
      const trialEnd = addDays(createdAt, 14);
      const seats = between(...SIZE_SEATS[size]);

      const company = {
        name,
        logo: picture('logos', name),
        industry,
        size,
        plan: 'pro',
        status: 'trialing',
        mrr: 0,
        seats,
        country: countryName,
        city,
        // A few kilometers around the city center
        lat: +(lat + (random() - 0.5) * 0.08).toFixed(4),
        lng: +(lng + (random() - 0.5) * 0.08).toFixed(4),
        is_verified: false,
        trial_ends_on: null,
        metadata: {
          acquisition: { source: weighted(SOURCES), landing_page: pick(['/', '/pricing', '/templates', '/compare/spreadsheets', '/blog/remote-teams']) },
          workspace: slugify(name),
          integrations: shuffle(INTEGRATIONS).slice(0, between(0, 4)),
          features: { sso: false, audit_log: false, api_access: false }
        },
        created_at: createdAt,
        // Not saved: used to generate the users and the tickets
        _domain: `${slugify(name)}.example`,
        _vat: country.vat,
        _sepa: country.sepa,
        _endedAt: null
      };
      companies.push(company);

      // Still in trial
      if (trialEnd > now) {
        company.trial_ends_on = dateOnly(trialEnd);
        continue;
      }

      // Trial not converted: free plan
      const bigCompany = ['51-200', '201-1000', '1000+'].includes(size);
      if (!chance(bigCompany ? 0.7 : 0.55)) {
        Object.assign(company, { plan: 'free', status: 'active', seats: Math.min(seats, between(1, 3)), is_verified: chance(0.3) });
        continue;
      }

      const plan = bigCompany && chance(0.45) ? 'enterprise' : weighted({ starter: 55, pro: 45 });
      const yearly = chance(plan === 'enterprise' ? 0.2 : 0.15);
      const seatPrice = Math.round(SEAT_PRICES[plan] * (yearly ? 0.8 : 1));
      let paymentMethod = 'card';
      if (plan === 'enterprise' && chance(0.6)) {
        paymentMethod = 'bank_transfer';
      }
      else if (country.sepa && chance(0.35)) {
        paymentMethod = 'sepa_debit';
      }
      const subscription = {
        plan,
        billing_cycle: yearly ? 'yearly' : 'monthly',
        seats,
        seat_price: seatPrice,
        mrr: 0,
        status: 'active',
        started_at: trialEnd,
        renews_on: null,
        canceled_at: null,
        cancel_reason: null,
        _company: company
      };
      subscriptions.push(subscription);
      Object.assign(company, {
        plan,
        status: 'active',
        is_verified: chance(0.8),
        metadata: { ...company.metadata, features: { sso: plan === 'enterprise', audit_log: plan === 'enterprise', api_access: plan !== 'starter' } }
      });

      // Month after month: invoices, seats added by growing teams, and churn
      let currentSeats = seats;
      for (let month = 0; ; month++) {
        const periodStart = addMonths(trialEnd, month);
        if (periodStart > now) {
          subscription.renews_on = dateOnly(periodStart);
          break;
        }
        // Yearly subscriptions can only end at their renewal
        let churn = MONTHLY_CHURN[plan];
        if (yearly) {
          churn = month % 12 === 0 ? MONTHLY_CHURN[plan] * 6 : 0;
        }
        if (month > 0 && chance(churn)) {
          Object.assign(subscription, { status: 'canceled', canceled_at: minDate(workingTime(periodStart), now), cancel_reason: weighted(CANCEL_REASONS) });
          Object.assign(company, { status: 'churned', mrr: 0 });
          company._endedAt = subscription.canceled_at;
          break;
        }
        if (month > 0 && chance(0.15)) {
          currentSeats += between(1, Math.max(2, Math.round(currentSeats * 0.1)));
        }
        if (yearly && month % 12 !== 0) {
          continue;
        }

        const amount = currentSeats * seatPrice * (yearly ? 12 : 1);
        const tax = Math.round(amount * company._vat / 100);
        const dueOn = addDays(periodStart, paymentMethod === 'bank_transfer' ? 30 : 7);
        const invoice = {
          number: null,
          status: 'paid',
          amount,
          tax,
          total: amount + tax,
          payment_method: paymentMethod,
          issued_on: dateOnly(periodStart),
          due_on: dateOnly(dueOn),
          paid_at: null,
          pdf_size: between(38000, 96000),
          _company: company,
          _subscription: subscription,
          _issuedAt: periodStart
        };
        if (dueOn > now) {
          invoice.status = paymentMethod === 'card' ? 'paid' : 'open';
        }
        else if (chance(0.008)) {
          invoice.status = 'refunded';
        }
        else if (chance(0.004)) {
          invoice.status = 'void';
        }
        if (['paid', 'refunded'].includes(invoice.status)) {
          const delay = { card: exponential(0.2), sepa_debit: 2 + random() * 2, bank_transfer: 5 + random() * 20 }[paymentMethod];
          invoice.paid_at = minDate(addHours(periodStart, 8 + delay * 24), now);
        }
        invoices.push(invoice);
      }

      subscription.seats = currentSeats;
      if (subscription.status === 'active') {
        subscription.mrr = currentSeats * seatPrice;
        Object.assign(company, { seats: currentSeats, mrr: subscription.mrr });
      }
    }
  }

  // A few customers are late: their last invoices are past due
  shuffle(subscriptions.filter(s => s.status === 'active' && s.billing_cycle === 'monthly' && s._company.created_at < addDays(now, -90)))
    .slice(0, 14)
    .forEach(subscription => {
      const late = invoices.filter(i => i._subscription === subscription && new Date(i.due_on) < now).slice(-between(1, 2));
      late.forEach(invoice => Object.assign(invoice, { status: 'past_due', paid_at: null }));
      if (late.length) {
        subscription.status = 'past_due';
        subscription._company.status = 'past_due';
      }
    });

  // Users
  const users = [];
  companies.forEach(company => {
    const count = company.plan === 'free' ? between(1, 3) : Math.min(company.seats, between(1, 3) + Math.round(company.seats * 0.1), 30);
    const lastActivity = company._endedAt || now;
    const emails = new Set();
    for (let i = 0; i < count; i++) {
      const firstname = pick(FIRSTNAMES);
      const lastname = pick(LASTNAMES);
      let email = `${slugify(firstname)}.${slugify(lastname)}@${company._domain}`;
      if (emails.has(email)) {
        email = `${slugify(firstname)}.${slugify(lastname)}${i + 1}@${company._domain}`;
      }
      emails.add(email);
      const createdAt = i === 0 ? company.created_at : minDate(addHours(company.created_at, exponential(30 * 24) + 1), lastActivity);
      const active = company.status !== 'churned' && chance(0.93);
      users.push({
        firstname,
        lastname,
        email,
        avatar: picture('avatars', `${firstname} ${lastname}`),
        job_title: i === 0 ? pick(['CEO', 'Founder', 'COO', 'Head of Operations', 'CTO']) : pick(JOB_TITLES),
        role: i === 0 ? 'owner' : weighted({ admin: 12, member: 80, guest: 8 }),
        is_active: active,
        has_2fa: chance(company.plan === 'enterprise' ? 0.75 : 0.3),
        last_seen_at: active ? minDate(addHours(lastActivity, -exponential(company.status === 'trialing' ? 30 : 140)), now) : addDays(lastActivity, -between(0, 20)),
        created_at: createdAt,
        _company: company
      });
    }
  });

  // Support tickets
  const tickets = [];
  companies.forEach(company => {
    const companyUsers = users.filter(u => u._company === company);
    const end = company._endedAt || now;
    const months = (end - company.created_at) / (30 * DAY);
    const monthlyRate = company.plan === 'free' ? 0.06 : 0.2 + companyUsers.length * 0.02;
    for (let i = poisson(months * monthlyRate) + (company.status === 'trialing' && chance(0.2) ? 1 : 0); i > 0; i--) {
      const category = weighted({ bug: 30, account: 20, billing: company.plan === 'free' ? 4 : 18, integration: 17, feature_request: 15 });
      const [subject, body] = pick(TICKETS[category]);
      const createdAt = new Date(company.created_at.getTime() + random() * (end - company.created_at));
      const priority = weighted(category === 'feature_request' ? { low: 70, normal: 30 } : { low: 20, normal: 50, high: 20, urgent: 10 });
      const ageInDays = (now - createdAt) / DAY;
      let status;
      if (ageInDays < 2) {
        status = weighted({ open: 60, pending: 25, solved: 15 });
      }
      else if (ageInDays < 10) {
        status = weighted({ open: 15, pending: 25, solved: 60 });
      }
      else {
        status = weighted({ solved: 97, pending: 3 });
      }
      const firstResponse = status === 'open' && chance(0.5) ? null : minDate(addHours(createdAt, exponential(priority === 'urgent' ? 0.7 : 4)), now);
      const solvedAt = status === 'solved' ? minDate(addHours(firstResponse || createdAt, 1 + exponential(30)), now) : null;
      tickets.push({
        subject,
        body,
        category,
        priority,
        status,
        channel: weighted(company.plan === 'enterprise' ? { email: 45, chat: 35, phone: 20 } : { email: 55, chat: 40, phone: 5 }),
        satisfaction: solvedAt && chance(0.65) ? Number(weighted({ 5: 55, 4: 25, 3: 10, 2: 6, 1: 4 })) : null,
        tags: shuffle(TICKET_TAGS[category]).slice(0, between(1, 2)),
        created_at: createdAt,
        first_response_at: firstResponse,
        solved_at: solvedAt,
        _company: company,
        _user: pick(companyUsers)
      });
    }
  });

  // Ids in chronological order
  const byDate = key => (a, b) => a[key] - b[key];
  companies.sort(byDate('created_at')).forEach((c, i) => { c.id = i + 1; });
  users.sort(byDate('created_at')).forEach((u, i) => { u.id = i + 1; });
  subscriptions.sort(byDate('started_at')).forEach((s, i) => { s.id = i + 1; });
  invoices.sort(byDate('_issuedAt')).forEach((invoice, i) => {
    invoice.id = i + 1;
    invoice.number = `INV-${String(10240 + i).padStart(6, '0')}`;
  });
  tickets.sort(byDate('created_at')).forEach((t, i) => { t.id = i + 1; });

  // Saved columns only: the "_" keys are dropped, the links become ids
  const rows = (list, links = {}) => list.map(item => {
    const row = Object.fromEntries(Object.entries(item).filter(([key]) => !key.startsWith('_')));
    Object.entries(links).forEach(([column, key]) => { row[column] = item[key] ? item[key].id : null; });
    return row;
  });

  return {
    referenceDate: dateOnly(today),
    companies: rows(companies),
    users: rows(users, { company_id: '_company' }),
    subscriptions: rows(subscriptions, { company_id: '_company' }),
    invoices: rows(invoices, { company_id: '_company', subscription_id: '_subscription' }),
    tickets: rows(tickets, { company_id: '_company', user_id: '_user' })
  };
};

// Database -----------------------------------------------------------------------------------------------------------

const bulkCreate = async (model, rows, transaction) => {
  // By chunks: SQLite limits the size of a statement
  for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
    await model.bulkCreate(rows.slice(i, i + CHUNK_SIZE), { transaction });
  }
};

const seed = async ({ sequelize, db, TABLES }) => {
  const data = generate();

  await sequelize.transaction(async transaction => {
    for (const table of TABLES) {
      await bulkCreate(db[table], data[table], transaction);
    }
    await sequelize.query('DELETE FROM demo_meta', { transaction });
    await sequelize.query('INSERT INTO demo_meta (reference_date) VALUES (?)', { replacements: [data.referenceDate], transaction });
  });

  return Object.fromEntries(TABLES.map(table => [table, data[table].length]));
};

const columnsOfType = (model, types) => Object.entries(model.rawAttributes)
  .filter(([, attribute]) => types.includes(attribute.type.key))
  .map(([name, attribute]) => attribute.field || name);

// Moves every date forward by the days elapsed since the data were generated (or last moved): the demo always ends today.
// The number of days comes from the database itself and the columns from the models: nothing here is a user input
const shiftDates = async ({ sequelize, db, TABLES }) => {
  const [[meta]] = await sequelize.query(
    "SELECT CAST(julianday(date('now')) - julianday(reference_date) AS INTEGER) AS days FROM demo_meta LIMIT 1"
  );
  const days = meta ? parseInt(meta.days, 10) : 0;
  if (!Number.isInteger(days) || days <= 0) {
    return 0;
  }

  const modifier = `+${days} days`;
  await sequelize.transaction(async transaction => {
    for (const table of TABLES) {
      // Dates: "YYYY-MM-DD HH:MM:SS.SSS +00:00" (Sequelize format), dates only: "YYYY-MM-DD"
      const sets = [
        ...columnsOfType(db[table], ['DATE']).map(column => `\`${column}\` = strftime('%Y-%m-%d %H:%M:%f', \`${column}\`, :modifier) || ' +00:00'`),
        ...columnsOfType(db[table], ['DATEONLY']).map(column => `\`${column}\` = date(\`${column}\`, :modifier)`)
      ];
      if (sets.length) {
        await sequelize.query(`UPDATE \`${db[table].tableName}\` SET ${sets.join(', ')}`, { replacements: { modifier }, transaction });
      }
    }
    await sequelize.query("UPDATE demo_meta SET reference_date = date('now')", { transaction });
  });

  return days;
};

// Creates the tables and the data when demo.sqlite is missing (or empty), else brings the dates back to today
const prepareDatabase = async context => {
  const { sequelize, db } = context;

  await sequelize.sync();
  await sequelize.query('CREATE TABLE IF NOT EXISTS demo_meta (reference_date TEXT NOT NULL)');

  if (await db.companies.count() === 0) {
    const counts = await seed(context);
    return { seeded: true, counts, shiftedDays: 0 };
  }

  const shiftedDays = await shiftDates(context);
  return { seeded: false, counts: null, shiftedDays };
};

module.exports = { prepareDatabase, generate };
