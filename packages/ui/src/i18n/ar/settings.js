// Settings and license screens (src/settings, src/license)
export default {
  // Layout and routes

  // General
  "Name and logo of this admin panel, visible by all its users. They are the {name} and {logo} options of your server: change them in your code and deploy, they are the same in every environment.":
    "اسم لوحة الإدارة هذه وشعارها، ويراهما جميع مستخدميها. هما الخيار {name} والخيار {logo} في خادمك: يمكنك تغييرهما في الشيفرة ثم النشر، وهما متطابقان في جميع البيئات.",
  Name: "الاسم",
  "Shown in the sidebar, the login page and the browser tab.":
    "يظهر في الشريط الجانبي وصفحة تسجيل الدخول وتبويب المتصفح.",
  Logo: "الشعار",
  "Shown next to the name.": "يظهر بجانب الاسم.",
  "No logo: the first letter of the name is shown.": "بلا شعار: يُعرض الحرف الأول من الاسم.",
  Installation: "التثبيت",
  "Everything is stored in your own database. Nothing leaves your server.":
    "كل شيء مخزَّن في قاعدة بياناتك أنت. لا شيء يغادر خادمك.",
  Database: "قاعدة البيانات",
  Package: "الحزمة",

  // Users
  "People who can open {app}. The list is the {option} option of your server: change it in your code and deploy, it is the same in every environment.":
    "الأشخاص الذين يمكنهم فتح {app}. القائمة هي الخيار {option} في خادمك: يمكنك تغييرها في الشيفرة ثم النشر، وهي متطابقة في جميع البيئات.",
  "People who can open {app}. They sign in through your application, which also gives them their role. They appear here the first time they come.":
    "الأشخاص الذين يمكنهم فتح {app}. يسجّلون الدخول عبر تطبيقك، وهو الذي يمنحهم دورهم أيضًا. يظهرون هنا عند أول زيارة لهم.",
  Role: "الدور",
  "Sign-in": "تسجيل الدخول",
  Status: "الحالة",
  "Cannot sign in": "تسجيل الدخول غير ممكن",
  Active: "نشط",
  "Email code": "رمز عبر البريد الإلكتروني",
  You: "أنت",

  // Roles
  "A custom role defines what its users can see and do: sections, models and operations. Roles are the {option} option of your server, the same in every environment. Admins always have full access.":
    "يحدّد الدور المخصَّص ما يمكن لمستخدميه رؤيته وفعله: الأقسام والنماذج والعمليات. الأدوار هي الخيار {option} في خادمك، وهي متطابقة في جميع البيئات. للمشرفين دائمًا وصول كامل.",
  "Without a custom role, a member sees all the data and dashboards, and has no access to the settings.":
    "بدون دور مخصَّص، يرى العضو جميع البيانات ولوحات المعلومات، ولا يملك حق الوصول إلى الإعدادات.",
  "The users of the roles below cannot sign in without the license.":
    "لا يستطيع مستخدمو الأدوار أدناه تسجيل الدخول بدون الترخيص.",
  "No custom role yet": "لا يوجد دور مخصَّص بعد",
  "Members see all the data and dashboards. Declare a role in the “roles” option of your server to limit what some users can see and do, then give it to them in “users”.":
    "يرى الأعضاء جميع البيانات ولوحات المعلومات. يمكنك تعريف دور في الخيار «roles» في خادمك للحد مما يمكن لبعض المستخدمين رؤيته وفعله، ثم منحه لهم في «users».",
  "No section": "لا يوجد قسم",
  "Dashboards: all": "لوحات المعلومات: الكل",
  "Dashboards: none": "لوحات المعلومات: لا شيء",
  "Dashboards: none, except {list}": "لوحات المعلومات: لا شيء، ما عدا {list}",
  "Dashboards: all, without {list}": "لوحات المعلومات: الكل، ما عدا {list}",
  "This role gives access to no model.": "لا يتيح هذا الدور الوصول إلى أي نموذج.",
  Model: "النموذج",
  Update: "تعديل",
  Segments: "الشرائح",

  // Scope of an operation
  "Operation settings": "إعدادات العملية",
  Scope: "النطاق",
  "Only some of them": "بعضها فقط",
  "Nothing to select on this model.": "لا شيء يمكن تحديده في هذا النموذج.",

  // AI agents
  "Let your AI agents work in this admin panel, under your control.":
    "وكلاء الذكاء الاصطناعي لديك يعملون في لوحة الإدارة هذه، تحت سيطرتك.",
  "An MCP server mounted next to this admin panel: nothing to host, no data sent to a third party.":
    "خادم MCP مركَّب بجانب لوحة الإدارة هذه: لا شيء يحتاج إلى استضافة، ولا تُرسل أي بيانات إلى طرف ثالث.",
  "Agent keys limited to some models, read only or not, revocable at once.":
    "مفاتيح وكلاء مقصورة على بعض النماذج، للقراءة فقط أو لا، ويمكن إبطالها فورًا.",
  "Actions asked by an agent wait for the approval of a human.":
    "الإجراءات التي يطلبها وكيل تنتظر موافقة إنسان.",
  "A log of every call made by an agent.": "سجل لكل استدعاء يجريه وكيل.",
  "Agents connect to the MCP server of this admin panel with a key. They see what their key allows, and a human approves the actions they ask to run.":
    "يتصل الوكلاء بخادم MCP الخاص بلوحة الإدارة هذه باستخدام مفتاح. يرون ما يتيحه مفتاحهم، ويوافق إنسان على الإجراءات التي يطلبون تنفيذها.",
  Refresh: "تحديث",
  "New agent key": "مفتاح وكيل جديد",
  "The MCP server is not available on this installation.": "خادم MCP غير متاح في هذا التثبيت.",
  "MCP endpoint": "نقطة وصول MCP",
  "the MCP endpoint": "نقطة وصول MCP",
  Section: "القسم",
  "Agent keys": "مفاتيح الوكلاء",
  "Pending approvals": "الموافقات المعلّقة",
  "dddd, MMMM Do YYYY, HH:mm:ss": "dddd، D MMMM YYYY، HH:mm:ss",

  "No agent key yet": "لا يوجد مفتاح وكيل بعد",
  "Create a key to connect an AI agent (Claude, Cursor, your own agent…) to this admin panel through its MCP server.":
    "يمكنك إنشاء مفتاح لربط وكيل ذكاء اصطناعي (Claude أو Cursor أو وكيلك الخاص…) بلوحة الإدارة هذه عبر خادم MCP الخاص بها.",
  Access: "الوصول",
  "Last used": "آخر استخدام",
  Expires: "انتهاء الصلاحية",
  "Created {when} by {name}": "أُنشئ {when} بواسطة {name}",
  "Created {when}": "أُنشئ {when}",
  "All the models": "جميع النماذج",
  "No model": "لا يوجد نموذج",
  "Read and propose actions": "القراءة واقتراح الإجراءات",
  "Read only": "للقراءة فقط",
  "Free queries": "استعلامات حرة",
  Never: "أبدًا",
  Expired: "منتهي الصلاحية",
  "Actions for {name}": "إجراءات: {name}",
  Revoke: "إبطال",
  "Revoke the agent key": "إبطال مفتاح الوكيل",
  "The agent using “{name}” loses its access at once. This cannot be undone.":
    "يفقد الوكيل الذي يستخدم «{name}» وصوله فورًا. لا يمكن التراجع عن هذا الإجراء.",
  "The agent key has been revoked": "تم إبطال مفتاح الوكيل",

  "No pending request": "لا توجد طلبات معلّقة",
  "When an agent asks to run an action, it waits here until someone approves or rejects it.":
    "عندما يطلب وكيل تنفيذ إجراء، ينتظر الطلب هنا إلى أن يوافق عليه أحد أو يرفضه.",
  "Approvals are not available": "الموافقات غير متاحة",
  "This installation has no agent store: agents can read the data but cannot ask to run actions.":
    "لا يحتوي هذا التثبيت على مخزن للوكلاء: يمكن للوكلاء قراءة البيانات لكن لا يمكنهم طلب تنفيذ إجراءات.",
  "{agent} wants to run {action}": "{agent} يطلب تنفيذ: {action}",
  "Unknown agent": "وكيل غير معروف",
  "Waiting for approval": "بانتظار الموافقة",
  "Your role does not allow you to run this action": "دورك لا يسمح لك بتنفيذ هذا الإجراء",
  Reject: "رفض",
  Approve: "موافقة",
  "Reject the request": "رفض الطلب",
  "“{action}” will not run. The agent is told so.": "لن يُنفَّذ الإجراء «{action}»، وسيُبلَّغ الوكيل بذلك.",
  "Reason (optional)": "السبب (اختياري)",
  "Approve this action?": "الموافقة على هذا الإجراء؟",
  "“{action}” will run now on {count} item, on behalf of the agent “{agent}”.": {
    zero: "سيُنفَّذ الإجراء «{action}» الآن دون أي عنصر، نيابةً عن الوكيل «{agent}».",
    one: "سيُنفَّذ الإجراء «{action}» الآن على عنصر واحد، نيابةً عن الوكيل «{agent}».",
    two: "سيُنفَّذ الإجراء «{action}» الآن على عنصرين، نيابةً عن الوكيل «{agent}».",
    few: "سيُنفَّذ الإجراء «{action}» الآن على {count} عناصر، نيابةً عن الوكيل «{agent}».",
    many: "سيُنفَّذ الإجراء «{action}» الآن على {count} عنصرًا، نيابةً عن الوكيل «{agent}».",
    other: "سيُنفَّذ الإجراء «{action}» الآن على {count} عنصر، نيابةً عن الوكيل «{agent}».",
  },
  unknown: "غير معروف",
  "Approve and run": "موافقة وتنفيذ",
  "The action has been approved but failed: {error}": "تمت الموافقة على الإجراء لكنه فشل: {error}",
  "unknown error": "خطأ غير معروف",
  "The action has been run": "تم تنفيذ الإجراء",
  "The request has been rejected": "تم رفض الطلب",

  "No agent activity yet": "لا يوجد نشاط للوكلاء بعد",
  "Every call of an agent is logged here.": "يُسجَّل هنا كل استدعاء يجريه وكيل.",
  When: "التاريخ",
  Agent: "الوكيل",
  Tool: "الأداة",
  Result: "النتيجة",
  Duration: "المدة",
  Success: "نجاح",

  // Agent key modals
  "A key lets one AI agent reach this admin panel through its MCP server. Create one key per agent, so each can be revoked on its own.":
    "يتيح المفتاح لوكيل ذكاء اصطناعي واحد الوصول إلى لوحة الإدارة هذه عبر خادم MCP الخاص بها. يُفضَّل إنشاء مفتاح لكل وكيل، ليمكن إبطال كل مفتاح على حدة.",
  "Create the key": "إنشاء المفتاح",
  "Shown in the approvals and in the agent activity.": "يظهر في الموافقات وفي نشاط الوكلاء.",
  "ex: Support assistant": "مثال: مساعد الدعم",
  Models: "النماذج",
  "The agent reads the data and can ask to run your actions: a human approves each action before it runs. It never edits a record itself.":
    "يقرأ الوكيل البيانات ويمكنه طلب تنفيذ إجراءاتك: يوافق إنسان على كل إجراء قبل تنفيذه. لا يعدّل الوكيل أي عنصر بنفسه أبدًا.",
  "The agent can only read the data.": "يمكن للوكيل قراءة البيانات فقط.",
  "The agent writes its own read-only queries (SQL, or an aggregation pipeline with MongoDB): joins and totals in one query. It can read every table and every column of your database, not only your models.":
    "يكتب الوكيل استعلاماته الخاصة للقراءة فقط (SQL، أو مسار تجميع مع MongoDB): عمليات ربط ومجاميع في استعلام واحد. يمكنه قراءة جميع الجداول وجميع الأعمدة في قاعدة بياناتك، لا نماذجك فقط.",
  "Allow free read-only queries": "السماح بالاستعلامات الحرة للقراءة فقط",
  Expiration: "انتهاء الصلاحية",
  "30 days": "30 يومًا",
  "90 days": "90 يومًا",
  "1 year": "سنة واحدة",
  "Add this to the MCP settings of your editor (ex: {path}).":
    "يُضاف هذا إلى إعدادات MCP في محرّرك (مثال: {path}).",
  "Run this command in your terminal.": "يُنفَّذ هذا الأمر في الطرفية.",
  "Add this to {file} (it uses the {bridge} bridge).": "يُضاف هذا إلى {file} (يستخدم الجسر {bridge}).",
  "Agent key created: {name}": "تم إنشاء مفتاح الوكيل: {name}",
  "I have copied the token": "نسختُ رمز الوصول",
  "This token is shown {once}: only its hash is stored. Copy it now and keep it in a safe place.":
    "يُعرض رمز الوصول هذا {once}: لا تُخزَّن سوى بصمته. يُرجى نسخه الآن وحفظه في مكان آمن.",
  "only once": "مرة واحدة فقط",
  "Agent token": "رمز وصول الوكيل",
  "the agent token": "رمز وصول الوكيل",
  "Connect your agent": "ربط وكيلك",
  "MCP client": "عميل MCP",
  "the configuration": "التهيئة",

  // License
  "{brand} is free for small teams. The Pro license is a one-time purchase, verified on your server: no account, no call to a license server.":
    "{brand} مجاني للفرق الصغيرة. ترخيص Pro شراء لمرة واحدة، ويُتحقق منه على خادمك: بلا حساب، وبلا اتصال بخادم تراخيص.",
  "Current plan": "الباقة الحالية",
  Free: "مجانية",
  "The license key of this installation is not valid.": "مفتاح ترخيص هذا التثبيت غير صالح.",
  "Licensed to": "صاحب الترخيص",
  Projects: "المشاريع",
  Unlimited: "غير محدود",
  Validity: "الصلاحية",
  "Never expires, every version included": "لا ينتهي أبدًا، ويشمل جميع الإصدارات",
  "Remove the key": "إزالة المفتاح",
  "Remove the license key": "إزالة مفتاح الترخيص",
  "This admin panel goes back to the free plan: AI agents stop working and the users with a custom role cannot sign in anymore. If your server restricts the admin to some IP addresses, nobody can come in until a key is set in its options. Nothing is deleted, and you can paste the key again at any time.":
    "تعود لوحة الإدارة هذه إلى الباقة المجانية: يتوقف وكلاء الذكاء الاصطناعي عن العمل، ولا يستطيع المستخدمون ذوو الأدوار المخصَّصة تسجيل الدخول بعد ذلك. إذا كان خادمك يقصر لوحة الإدارة على بعض عناوين IP، فلن يتمكن أحد من الدخول إلى أن يُضبط مفتاح في خياراته. لا يُحذف شيء، ويمكنك لصق المفتاح من جديد في أي وقت.",
  "The license key has been removed": "تمت إزالة مفتاح الترخيص",
  "Replace the key": "استبدال المفتاح",
  "License key": "مفتاح الترخيص",
  "Paste the key you received by email. It can also be set in your code or with an environment variable.":
    "يُرجى لصق المفتاح الذي وصلك عبر البريد الإلكتروني. يمكن أيضًا ضبطه في الشيفرة أو بمتغير بيئة.",
  "What Pro unlocks": "ما الذي يتيحه Pro",
  Feature: "الميزة",
  Included: "مشمول",
  "Not included": "غير مشمول",
  "Data: create, update, delete, filters, segments, actions, CSV export":
    "البيانات: إنشاء، تعديل، حذف، عوامل تصفية، شرائح، إجراءات، تصدير CSV",
  "Dashboards and charts, model settings, collaboration":
    "لوحات المعلومات والمخططات، إعدادات النماذج، التعاون",
  "Unlimited users": "مستخدمون بلا حد",
  "Custom roles (per-model permissions)": "أدوار مخصَّصة (صلاحيات لكل نموذج)",
  "AI agents: MCP server, agent keys, human approvals, agent logs":
    "وكلاء الذكاء الاصطناعي: خادم MCP، مفاتيح الوكلاء، موافقات بشرية، سجلات الوكلاء",
  "IP restriction: the admin only answers to the addresses you list":
    "تقييد عناوين IP: لا تستجيب لوحة الإدارة إلا للعناوين المدرجة في قائمتك",
  "Single sign-on: Google, Microsoft, Okta, GitHub, OpenID Connect":
    "تسجيل الدخول الموحَّد: Google، Microsoft، Okta، GitHub، OpenID Connect",

  // License key form, upgrade notice and dialog
  "Buy a license": "شراء ترخيص",
  "The license has been activated": "تم تفعيل الترخيص",
  Activate: "تفعيل",
  "{feature} is a Pro feature": "{feature}: ميزة من ميزات Pro",
  "This is a Pro feature": "هذه ميزة من ميزات Pro",
  "This needs a Pro license.": "يتطلب هذا ترخيص Pro.",
  "The license is a one-time purchase, verified offline.": "الترخيص شراء لمرة واحدة، ويُتحقق منه بلا اتصال بالإنترنت.",
  "Already have a key? Paste it here": "لديك مفتاح بالفعل؟ يمكنك لصقه هنا",
  "Ask an admin to activate a license in Settings › License.":
    "يُرجى طلب تفعيل ترخيص من أحد المشرفين في الإعدادات › الترخيص.",
  "One-time purchase, no subscription. Paste your license key to unlock it":
    "شراء لمرة واحدة، بلا اشتراك. يُرجى لصق مفتاح الترخيص لإتاحة هذه الميزة",
  "Custom roles": "الأدوار المخصَّصة",
  "Decide what each member can see and do: sections, models, operations, and the fields, actions and segments they can use.":
    "تحديد ما يمكن لكل عضو رؤيته وفعله: الأقسام والنماذج والعمليات، وكذلك الحقول والإجراءات والشرائح المتاحة له.",
  "Single sign-on": "تسجيل الدخول الموحَّد",
  "Let your team sign in with Google, Microsoft, Okta, GitHub or any OpenID Connect provider.":
    "إتاحة تسجيل الدخول لفريقك عبر Google أو Microsoft أو Okta أو GitHub أو أي مزوّد OpenID Connect.",
  "IP restriction": "تقييد عناوين IP",
  "Restrict the admin panel to the IP addresses you list, such as your office or your VPN.":
    "قصر لوحة الإدارة على عناوين IP المدرجة في قائمتك، مثل مكتبك أو شبكة VPN الخاصة بك.",
  "An MCP server for your AI agents: scoped agent keys, human approval before an action runs, and a log of everything they did.":
    "خادم MCP لوكلاء الذكاء الاصطناعي لديك: مفاتيح وكلاء محدودة النطاق، وموافقة بشرية قبل تنفيذ أي إجراء، وسجل لكل ما فعلوه.",
  "This key is not valid. Check that you pasted it entirely.":
    "هذا المفتاح غير صالح. يُرجى التأكد من لصقه كاملًا.",
  "This does not look like a license key. Check that you pasted it entirely.":
    "لا يبدو هذا مفتاح ترخيص. يُرجى التأكد من لصقه كاملًا.",
  "This license key is not valid.": "مفتاح الترخيص هذا غير صالح.",
};
