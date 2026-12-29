// Settings and license screens (src/settings, src/license)
export default {
  // Layout and routes

  // General
  "Name and logo of this admin panel, visible by all its users. They are the {name} and {logo} options of your server: change them in your code and deploy, they are the same in every environment.":
    "اس ایڈمن پینل کا نام اور لوگو، جو اس کے تمام صارفین کو نظر آتے ہیں۔ یہ آپ کے سرور کے {name} اور {logo} آپشنز ہیں: انہیں اپنے کوڈ میں بدلیں اور ڈیپلائے کریں، یہ ہر ماحول میں یکساں ہیں۔",
  Name: "نام",
  "Shown in the sidebar, the login page and the browser tab.":
    "سائڈبار، لاگ ان صفحے اور براؤزر ٹیب میں دکھایا جاتا ہے۔",
  Logo: "لوگو",
  "Shown next to the name.": "نام کے ساتھ دکھایا جاتا ہے۔",
  "No logo: the first letter of the name is shown.": "کوئی لوگو نہیں: نام کا پہلا حرف دکھایا جاتا ہے۔",
  Installation: "انسٹالیشن",
  "Everything is stored in your own database. Nothing leaves your server.":
    "سب کچھ آپ کے اپنے ڈیٹا بیس میں محفوظ ہوتا ہے۔ آپ کے سرور سے کچھ باہر نہیں جاتا۔",
  Database: "ڈیٹا بیس",
  Package: "پیکج",

  // Users
  "People who can open {app}. The list is the {option} option of your server: change it in your code and deploy, it is the same in every environment.":
    "وہ لوگ جو {app} کھول سکتے ہیں۔ یہ فہرست آپ کے سرور کا {option} آپشن ہے: اسے اپنے کوڈ میں بدلیں اور ڈیپلائے کریں، یہ ہر ماحول میں یکساں ہے۔",
  "People who can open {app}. They sign in through your application, which also gives them their role. They appear here the first time they come.":
    "وہ لوگ جو {app} کھول سکتے ہیں۔ وہ آپ کی ایپلیکیشن کے ذریعے سائن ان کرتے ہیں، جو انہیں ان کا کردار بھی دیتی ہے۔ وہ پہلی بار آنے پر یہاں ظاہر ہوتے ہیں۔",
  Role: "کردار",
  "Sign-in": "سائن ان",
  Status: "حالت",
  "Cannot sign in": "سائن ان نہیں کر سکتا",
  Active: "فعال",
  "Email code": "ای میل کوڈ",
  You: "آپ",

  // Roles
  "A custom role defines what its users can see and do: sections, models and operations. Roles are the {option} option of your server, the same in every environment. Admins always have full access.":
    "حسب ضرورت کردار طے کرتا ہے کہ اس کے صارفین کیا دیکھ اور کر سکتے ہیں: حصے، ماڈلز اور کارروائیاں۔ کردار آپ کے سرور کا {option} آپشن ہیں، جو ہر ماحول میں یکساں ہے۔ ایڈمنز کو ہمیشہ مکمل رسائی حاصل ہوتی ہے۔",
  "Without a custom role, a member sees all the data and dashboards, and has no access to the settings.":
    "حسب ضرورت کردار کے بغیر، رکن تمام ڈیٹا اور ڈیش بورڈز دیکھتا ہے، اور اسے ترتیبات تک رسائی نہیں ہوتی۔",
  "The users of the roles below cannot sign in without the license.":
    "نیچے دیے گئے کرداروں کے صارفین لائسنس کے بغیر سائن ان نہیں کر سکتے۔",
  "No custom role yet": "ابھی تک کوئی حسب ضرورت کردار نہیں",
  "Members see all the data and dashboards. Declare a role in the “roles” option of your server to limit what some users can see and do, then give it to them in “users”.":
    "اراکین تمام ڈیٹا اور ڈیش بورڈز دیکھتے ہیں۔ کچھ صارفین کے دیکھنے اور کرنے کی حد مقرر کرنے کے لیے اپنے سرور کے “roles” آپشن میں ایک کردار بیان کریں، پھر “users” میں انہیں وہ کردار دیں۔",
  "No section": "کوئی حصہ نہیں",
  "Dashboards: all": "ڈیش بورڈز: تمام",
  "Dashboards: none": "ڈیش بورڈز: کوئی نہیں",
  "Dashboards: none, except {list}": "ڈیش بورڈز: کوئی نہیں، سوائے {list}",
  "Dashboards: all, without {list}": "ڈیش بورڈز: تمام، سوائے {list}",
  "This role gives access to no model.": "یہ کردار کسی ماڈل تک رسائی نہیں دیتا۔",
  Model: "ماڈل",
  Update: "اپ ڈیٹ کریں",
  Segments: "سیگمنٹس",

  // Scope of an operation
  "Operation settings": "کارروائی کی ترتیبات",
  Scope: "دائرہ کار",
  "Only some of them": "صرف کچھ",
  "Nothing to select on this model.": "اس ماڈل پر منتخب کرنے کے لیے کچھ نہیں۔",

  // AI agents
  "Let your AI agents work in this admin panel, under your control.":
    "اپنے AI ایجنٹس کو اپنے کنٹرول میں اس ایڈمن پینل میں کام کرنے دیں۔",
  "An MCP server mounted next to this admin panel: nothing to host, no data sent to a third party.":
    "اس ایڈمن پینل کے ساتھ نصب ایک MCP سرور: کچھ ہوسٹ نہیں کرنا، کوئی ڈیٹا کسی تیسرے فریق کو نہیں بھیجا جاتا۔",
  "Agent keys limited to some models, read only or not, revocable at once.":
    "ایجنٹ کلیدیں جو کچھ ماڈلز تک محدود ہیں، صرف پڑھنے کے لیے ہوں یا نہیں، اور فوراً کالعدم کی جا سکتی ہیں۔",
  "Actions asked by an agent wait for the approval of a human.":
    "ایجنٹ کے مانگے ہوئے ایکشنز کسی انسان کی منظوری کا انتظار کرتے ہیں۔",
  "A log of every call made by an agent.": "ایجنٹ کی ہر کال کا لاگ۔",
  "Agents connect to the MCP server of this admin panel with a key. They see what their key allows, and a human approves the actions they ask to run.":
    "ایجنٹس ایک کلید کے ساتھ اس ایڈمن پینل کے MCP سرور سے جڑتے ہیں۔ وہ وہی دیکھتے ہیں جس کی ان کی کلید اجازت دیتی ہے، اور جو ایکشنز وہ چلانے کو کہتے ہیں انہیں ایک انسان منظور کرتا ہے۔",
  Refresh: "ریفریش کریں",
  "New agent key": "نئی ایجنٹ کلید",
  "The MCP server is not available on this installation.": "اس انسٹالیشن پر MCP سرور دستیاب نہیں۔",
  "MCP endpoint": "MCP اینڈ پوائنٹ",
  "the MCP endpoint": "MCP اینڈ پوائنٹ",
  Section: "حصہ",
  "Agent keys": "ایجنٹ کلیدیں",
  "Pending approvals": "زیر التوا منظوریاں",
  "dddd, MMMM Do YYYY, HH:mm:ss": "dddd، D MMMM YYYY، HH:mm:ss",

  "No agent key yet": "ابھی تک کوئی ایجنٹ کلید نہیں",
  "Create a key to connect an AI agent (Claude, Cursor, your own agent…) to this admin panel through its MCP server.":
    "کسی AI ایجنٹ (Claude، Cursor، آپ کا اپنا ایجنٹ…) کو اس ایڈمن پینل کے MCP سرور کے ذریعے اس سے جوڑنے کے لیے ایک کلید بنائیں۔",
  Access: "رسائی",
  "Last used": "آخری استعمال",
  Expires: "میعاد ختم",
  "Created {when} by {name}": "{when} بنائی گئی، بنانے والا: {name}",
  "Created {when}": "{when} بنائی گئی",
  "All the models": "تمام ماڈلز",
  "No model": "کوئی ماڈل نہیں",
  "Read and propose actions": "پڑھنا اور ایکشنز تجویز کرنا",
  "Read only": "صرف پڑھنا",
  "Free queries": "آزاد کوئریز",
  Never: "کبھی نہیں",
  Expired: "میعاد ختم ہو چکی",
  "Actions for {name}": "ایکشنز: {name}",
  Revoke: "کالعدم کریں",
  "Revoke the agent key": "ایجنٹ کلید کالعدم کریں",
  "The agent using “{name}” loses its access at once. This cannot be undone.":
    "“{name}” استعمال کرنے والے ایجنٹ کی رسائی فوراً ختم ہو جاتی ہے۔ یہ عمل واپس نہیں ہو سکتا۔",
  "The agent key has been revoked": "ایجنٹ کلید کالعدم کر دی گئی",

  "No pending request": "کوئی زیر التوا درخواست نہیں",
  "When an agent asks to run an action, it waits here until someone approves or rejects it.":
    "جب کوئی ایجنٹ ایکشن چلانے کو کہتا ہے تو وہ یہاں انتظار کرتا ہے جب تک کوئی اسے منظور یا مسترد نہ کر دے۔",
  "Approvals are not available": "منظوریاں دستیاب نہیں",
  "This installation has no agent store: agents can read the data but cannot ask to run actions.":
    "اس انسٹالیشن میں ایجنٹس کا اسٹور نہیں: ایجنٹس ڈیٹا پڑھ سکتے ہیں مگر ایکشنز چلانے کو نہیں کہہ سکتے۔",
  "{agent} wants to run {action}": "{agent} یہ ایکشن چلانا چاہتا ہے: {action}",
  "Unknown agent": "نامعلوم ایجنٹ",
  "Waiting for approval": "منظوری کا انتظار ہے",
  "Your role does not allow you to run this action": "آپ کا کردار آپ کو یہ ایکشن چلانے کی اجازت نہیں دیتا",
  Reject: "مسترد کریں",
  Approve: "منظور کریں",
  "Reject the request": "درخواست مسترد کریں",
  "“{action}” will not run. The agent is told so.": "“{action}” نہیں چلے گا۔ ایجنٹ کو اس کی اطلاع دی جاتی ہے۔",
  "Reason (optional)": "وجہ (اختیاری)",
  "Approve this action?": "یہ ایکشن منظور کریں؟",
  "“{action}” will run now on {count} item, on behalf of the agent “{agent}”.": [
    "“{action}” ابھی {count} آئٹم پر، ایجنٹ “{agent}” کی طرف سے چلے گا۔",
    "“{action}” ابھی {count} آئٹمز پر، ایجنٹ “{agent}” کی طرف سے چلے گا۔",
  ],
  unknown: "نامعلوم",
  "Approve and run": "منظور کریں اور چلائیں",
  "The action has been approved but failed: {error}": "ایکشن منظور ہوا مگر ناکام رہا: {error}",
  "unknown error": "نامعلوم خرابی",
  "The action has been run": "ایکشن چلا دیا گیا",
  "The request has been rejected": "درخواست مسترد کر دی گئی",

  "No agent activity yet": "ابھی تک ایجنٹس کی کوئی سرگرمی نہیں",
  "Every call of an agent is logged here.": "ایجنٹ کی ہر کال یہاں درج ہوتی ہے۔",
  When: "وقت",
  Agent: "ایجنٹ",
  Tool: "ٹول",
  Result: "نتیجہ",
  Duration: "دورانیہ",
  Success: "کامیاب",

  // Agent key modals
  "A key lets one AI agent reach this admin panel through its MCP server. Create one key per agent, so each can be revoked on its own.":
    "ایک کلید ایک AI ایجنٹ کو اس ایڈمن پینل کے MCP سرور کے ذریعے اس تک پہنچنے دیتی ہے۔ ہر ایجنٹ کے لیے الگ کلید بنائیں، تاکہ ہر ایک کو الگ سے کالعدم کیا جا سکے۔",
  "Create the key": "کلید بنائیں",
  "Shown in the approvals and in the agent activity.": "منظوریوں اور ایجنٹس کی سرگرمی میں دکھایا جاتا ہے۔",
  "ex: Support assistant": "مثلاً: سپورٹ اسسٹنٹ",
  Models: "ماڈلز",
  "The agent reads the data and can ask to run your actions: a human approves each action before it runs. It never edits a record itself.":
    "ایجنٹ ڈیٹا پڑھتا ہے اور آپ کے ایکشنز چلانے کو کہہ سکتا ہے: ہر ایکشن چلنے سے پہلے ایک انسان اسے منظور کرتا ہے۔ وہ خود کبھی کسی آئٹم میں ترمیم نہیں کرتا۔",
  "The agent can only read the data.": "ایجنٹ صرف ڈیٹا پڑھ سکتا ہے۔",
  "The agent writes its own read-only queries (SQL, or an aggregation pipeline with MongoDB): joins and totals in one query. It can read every table and every column of your database, not only your models.":
    "ایجنٹ صرف پڑھنے والی اپنی کوئریز خود لکھتا ہے (SQL، یا MongoDB کے ساتھ aggregation pipeline): ایک ہی کوئری میں joins اور مجموعے۔ وہ آپ کے ڈیٹا بیس کا ہر ٹیبل اور ہر کالم پڑھ سکتا ہے، صرف آپ کے ماڈلز نہیں۔",
  "Allow free read-only queries": "صرف پڑھنے والی آزاد کوئریز کی اجازت دیں",
  Expiration: "میعاد",
  "30 days": "30 دن",
  "90 days": "90 دن",
  "1 year": "1 سال",
  "Add this to the MCP settings of your editor (ex: {path}).":
    "اسے اپنے ایڈیٹر کی MCP ترتیبات میں شامل کریں (مثلاً: {path})۔",
  "Run this command in your terminal.": "یہ کمانڈ اپنے ٹرمینل میں چلائیں۔",
  "Add this to {file} (it uses the {bridge} bridge).": "اسے {file} میں شامل کریں (یہ {bridge} برج استعمال کرتا ہے)۔",
  "Agent key created: {name}": "ایجنٹ کلید بن گئی: {name}",
  "I have copied the token": "میں نے ٹوکن کاپی کر لیا ہے",
  "This token is shown {once}: only its hash is stored. Copy it now and keep it in a safe place.":
    "یہ ٹوکن {once} دکھایا جاتا ہے: صرف اس کا ہیش محفوظ ہوتا ہے۔ اسے ابھی کاپی کریں اور کسی محفوظ جگہ رکھیں۔",
  "only once": "صرف ایک بار",
  "Agent token": "ایجنٹ ٹوکن",
  "the agent token": "ایجنٹ ٹوکن",
  "Connect your agent": "اپنا ایجنٹ جوڑیں",
  "MCP client": "MCP کلائنٹ",
  "the configuration": "کنفیگریشن",

  // License
  "{brand} is free for small teams. The Pro license is a one-time purchase, verified on your server: no account, no call to a license server.":
    "{brand} چھوٹی ٹیموں کے لیے مفت ہے۔ Pro لائسنس ایک بار کی خریداری ہے، جس کی تصدیق آپ کے سرور پر ہوتی ہے: نہ کوئی اکاؤنٹ، نہ کسی لائسنس سرور کو کال۔",
  "Current plan": "موجودہ پلان",
  Free: "مفت",
  "The license key of this installation is not valid.": "اس انسٹالیشن کی لائسنس کلید درست نہیں۔",
  "Licensed to": "لائسنس یافتہ",
  Projects: "پروجیکٹس",
  Unlimited: "لامحدود",
  Validity: "میعاد",
  "Never expires, every version included": "کبھی ختم نہیں ہوتا، ہر ورژن شامل ہے",
  "Remove the key": "کلید ہٹائیں",
  "Remove the license key": "لائسنس کلید ہٹائیں",
  "This admin panel goes back to the free plan: AI agents stop working and the users with a custom role cannot sign in anymore. If your server restricts the admin to some IP addresses, nobody can come in until a key is set in its options. Nothing is deleted, and you can paste the key again at any time.":
    "یہ ایڈمن پینل مفت پلان پر واپس چلا جاتا ہے: AI ایجنٹس کام کرنا بند کر دیتے ہیں اور حسب ضرورت کردار والے صارفین مزید سائن ان نہیں کر سکتے۔ اگر آپ کا سرور ایڈمن کو کچھ IP ایڈریسز تک محدود رکھتا ہے تو جب تک اس کے آپشنز میں کلید سیٹ نہ ہو، کوئی اندر نہیں آ سکتا۔ کچھ بھی حذف نہیں ہوتا، اور آپ کسی بھی وقت کلید دوبارہ پیسٹ کر سکتے ہیں۔",
  "The license key has been removed": "لائسنس کلید ہٹا دی گئی",
  "Replace the key": "کلید تبدیل کریں",
  "License key": "لائسنس کلید",
  "Paste the key you received by email. It can also be set in your code or with an environment variable.":
    "ای میل سے ملنے والی کلید یہاں پیسٹ کریں۔ اسے آپ کے کوڈ میں یا کسی environment variable سے بھی سیٹ کیا جا سکتا ہے۔",
  "What Pro unlocks": "Pro میں کیا ملتا ہے",
  Feature: "فیچر",
  Included: "شامل",
  "Not included": "شامل نہیں",
  "Data: create, update, delete, filters, segments, actions, CSV export":
    "ڈیٹا: بنانا، اپ ڈیٹ کرنا، حذف کرنا، فلٹرز، سیگمنٹس، ایکشنز، CSV ایکسپورٹ",
  "Dashboards and charts, model settings, collaboration":
    "ڈیش بورڈز اور چارٹس، ماڈلز کی ترتیبات، تعاون",
  "Unlimited users": "لامحدود صارفین",
  "Custom roles (per-model permissions)": "حسب ضرورت کردار (ہر ماڈل کے لیے اجازتیں)",
  "AI agents: MCP server, agent keys, human approvals, agent logs":
    "AI ایجنٹس: MCP سرور، ایجنٹ کلیدیں، انسانی منظوریاں، ایجنٹس کے لاگز",
  "IP restriction: the admin only answers to the addresses you list":
    "IP پابندی: ایڈمن صرف ان ایڈریسز کو جواب دیتا ہے جو آپ درج کریں",
  "Single sign-on: Google, Microsoft, Okta, GitHub, OpenID Connect":
    "سنگل سائن آن: Google، Microsoft، Okta، GitHub، OpenID Connect",

  // License key form, upgrade notice and dialog
  "Buy a license": "لائسنس خریدیں",
  "The license has been activated": "لائسنس فعال ہو گیا",
  Activate: "فعال کریں",
  "{feature} is a Pro feature": "{feature}: ایک Pro فیچر",
  "This is a Pro feature": "یہ ایک Pro فیچر ہے",
  "This needs a Pro license.": "اس کے لیے Pro لائسنس درکار ہے۔",
  "The license is a one-time purchase, verified offline.": "لائسنس ایک بار کی خریداری ہے، جس کی تصدیق آف لائن ہوتی ہے۔",
  "Already have a key? Paste it here": "پہلے سے کلید موجود ہے؟ اسے یہاں پیسٹ کریں",
  "Ask an admin to activate a license in Settings › License.":
    "کسی ایڈمن سے کہیں کہ ترتیبات › لائسنس میں لائسنس فعال کرے۔",
  "One-time purchase, no subscription. Paste your license key to unlock it":
    "ایک بار کی خریداری، کوئی سبسکرپشن نہیں۔ اسے کھولنے کے لیے اپنی لائسنس کلید پیسٹ کریں",
  "Custom roles": "حسب ضرورت کردار",
  "Decide what each member can see and do: sections, models, operations, and the fields, actions and segments they can use.":
    "طے کریں کہ ہر رکن کیا دیکھ اور کر سکتا ہے: حصے، ماڈلز، کارروائیاں، اور وہ فیلڈز، ایکشنز اور سیگمنٹس جو وہ استعمال کر سکتا ہے۔",
  "Single sign-on": "سنگل سائن آن",
  "Let your team sign in with Google, Microsoft, Okta, GitHub or any OpenID Connect provider.":
    "اپنی ٹیم کو Google، Microsoft، Okta، GitHub یا کسی بھی OpenID Connect فراہم کنندہ کے ساتھ سائن ان کرنے دیں۔",
  "IP restriction": "IP پابندی",
  "Restrict the admin panel to the IP addresses you list, such as your office or your VPN.":
    "ایڈمن پینل کو ان IP ایڈریسز تک محدود کریں جو آپ درج کریں، جیسے آپ کا دفتر یا آپ کا VPN۔",
  "An MCP server for your AI agents: scoped agent keys, human approval before an action runs, and a log of everything they did.":
    "آپ کے AI ایجنٹس کے لیے ایک MCP سرور: محدود رسائی والی ایجنٹ کلیدیں، ایکشن چلنے سے پہلے انسانی منظوری، اور ان کے ہر کام کا لاگ۔",
  "This key is not valid. Check that you pasted it entirely.":
    "یہ کلید درست نہیں۔ چیک کریں کہ آپ نے اسے پورا پیسٹ کیا ہے۔",
  "This does not look like a license key. Check that you pasted it entirely.":
    "یہ لائسنس کلید نہیں لگتی۔ چیک کریں کہ آپ نے اسے پورا پیسٹ کیا ہے۔",
  "This license key is not valid.": "یہ لائسنس کلید درست نہیں۔",
};
