// Settings and license screens (src/settings, src/license)
export default {
  // Layout and routes

  // General
  "Name and logo of this admin panel, visible by all its users. They are the {name} and {logo} options of your server: change them in your code and deploy, they are the same in every environment.":
    "এই অ্যাডমিন প্যানেলের নাম ও লোগো, যা এর সব ব্যবহারকারী দেখতে পান। এগুলো আপনার সার্ভারের {name} ও {logo} অপশন: আপনার কোডে পরিবর্তন করে ডিপ্লয় করুন, সব এনভায়রনমেন্টে এগুলো একই থাকে।",
  Name: "নাম",
  "Shown in the sidebar, the login page and the browser tab.":
    "সাইডবারে, সাইন ইন পৃষ্ঠায় ও ব্রাউজারের ট্যাবে দেখানো হয়।",
  Logo: "লোগো",
  "Shown next to the name.": "নামের পাশে দেখানো হয়।",
  "No logo: the first letter of the name is shown.": "লোগো নেই: নামের প্রথম অক্ষরটি দেখানো হয়।",
  Installation: "ইনস্টলেশন",
  "Everything is stored in your own database. Nothing leaves your server.":
    "সবকিছু আপনার নিজের ডেটাবেসে সংরক্ষিত থাকে। কিছুই আপনার সার্ভারের বাইরে যায় না।",
  Database: "ডেটাবেস",
  Package: "প্যাকেজ",

  // Users
  "People who can open {app}. The list is the {option} option of your server: change it in your code and deploy, it is the same in every environment.":
    "যাঁরা {app} খুলতে পারেন। তালিকাটি আপনার সার্ভারের {option} অপশন: আপনার কোডে পরিবর্তন করে ডিপ্লয় করুন, সব এনভায়রনমেন্টে এটি একই থাকে।",
  "People who can open {app}. They sign in through your application, which also gives them their role. They appear here the first time they come.":
    "যাঁরা {app} খুলতে পারেন। তাঁরা আপনার অ্যাপ্লিকেশনের মাধ্যমে সাইন ইন করেন, যেটি তাঁদের রোলও ঠিক করে দেয়। প্রথমবার আসার পর তাঁরা এখানে দেখা যান।",
  Role: "রোল",
  "Sign-in": "সাইন ইন",
  Status: "স্ট্যাটাস",
  "Cannot sign in": "সাইন ইন করতে পারবেন না",
  Active: "সক্রিয়",
  "Email code": "ইমেলে কোড",
  You: "আপনি",

  // Roles
  "A custom role defines what its users can see and do: sections, models and operations. Roles are the {option} option of your server, the same in every environment. Admins always have full access.":
    "একটি কাস্টম রোল ঠিক করে দেয় এর ব্যবহারকারীরা কী দেখতে ও করতে পারবেন: সেকশন, মডেল ও অপারেশন। রোলগুলো আপনার সার্ভারের {option} অপশন, যা সব এনভায়রনমেন্টে একই থাকে। অ্যাডমিনদের সবসময় পূর্ণ অ্যাক্সেস থাকে।",
  "Without a custom role, a member sees all the data and dashboards, and has no access to the settings.":
    "কাস্টম রোল না থাকলে একজন সদস্য সব ডেটা ও ড্যাশবোর্ড দেখতে পান, এবং সেটিংসে তাঁর অ্যাক্সেস থাকে না।",
  "The users of the roles below cannot sign in without the license.":
    "নিচের রোলগুলোর ব্যবহারকারীরা লাইসেন্স ছাড়া সাইন ইন করতে পারবেন না।",
  "No custom role yet": "এখনও কোনো কাস্টম রোল নেই",
  "Members see all the data and dashboards. Declare a role in the “roles” option of your server to limit what some users can see and do, then give it to them in “users”.":
    "সদস্যরা সব ডেটা ও ড্যাশবোর্ড দেখতে পান। কিছু ব্যবহারকারী কী দেখতে ও করতে পারবেন তা সীমিত করতে আপনার সার্ভারের “roles” অপশনে একটি রোল ডিক্লেয়ার করুন, তারপর “users”-এ তাঁদের সেই রোলটি দিন।",
  "No section": "কোনো সেকশন নেই",
  "Dashboards: all": "ড্যাশবোর্ড: সব",
  "Dashboards: none": "ড্যাশবোর্ড: কোনোটি নয়",
  "Dashboards: none, except {list}": "ড্যাশবোর্ড: কোনোটি নয়, শুধু {list}",
  "Dashboards: all, without {list}": "ড্যাশবোর্ড: সব, {list} বাদে",
  "This role gives access to no model.": "এই রোল কোনো মডেলে অ্যাক্সেস দেয় না।",
  Model: "মডেল",
  Update: "আপডেট",
  Segments: "সেগমেন্ট",

  // Scope of an operation
  "Operation settings": "অপারেশনের সেটিংস",
  Scope: "পরিসর",
  "Only some of them": "শুধু কয়েকটি",
  "Nothing to select on this model.": "এই মডেলে নির্বাচন করার মতো কিছু নেই।",

  // AI agents
  "Let your AI agents work in this admin panel, under your control.":
    "আপনার AI এজেন্টদের এই অ্যাডমিন প্যানেলে কাজ করতে দিন, আপনার নিয়ন্ত্রণে।",
  "An MCP server mounted next to this admin panel: nothing to host, no data sent to a third party.":
    "এই অ্যাডমিন প্যানেলের পাশেই চালু একটি MCP সার্ভার: আলাদা করে কিছু হোস্ট করতে হয় না, কোনো ডেটা তৃতীয় পক্ষের কাছে যায় না।",
  "Agent keys limited to some models, read only or not, revocable at once.":
    "কিছু মডেলে সীমিত এজেন্ট কী, শুধু পড়ার জন্য বা তার বেশি, যা সঙ্গে সঙ্গে প্রত্যাহার করা যায়।",
  "Actions asked by an agent wait for the approval of a human.":
    "এজেন্টের চাওয়া অ্যাকশনগুলো একজন মানুষের অনুমোদনের অপেক্ষায় থাকে।",
  "A log of every call made by an agent.": "এজেন্টের করা প্রতিটি কলের লগ।",
  "Agents connect to the MCP server of this admin panel with a key. They see what their key allows, and a human approves the actions they ask to run.":
    "এজেন্টরা একটি কী দিয়ে এই অ্যাডমিন প্যানেলের MCP সার্ভারে সংযুক্ত হয়। তাদের কী যা অনুমতি দেয় তারা তা-ই দেখে, আর তারা যে অ্যাকশন চালাতে চায় সেগুলো একজন মানুষ অনুমোদন করেন।",
  Refresh: "রিফ্রেশ করুন",
  "New agent key": "নতুন এজেন্ট কী",
  "The MCP server is not available on this installation.": "এই ইনস্টলেশনে MCP সার্ভার উপলব্ধ নয়।",
  "MCP endpoint": "MCP এন্ডপয়েন্ট",
  "the MCP endpoint": "MCP এন্ডপয়েন্ট",
  Section: "সেকশন",
  "Agent keys": "এজেন্ট কী",
  "Pending approvals": "অনুমোদনের অপেক্ষায়",
  "dddd, MMMM Do YYYY, HH:mm:ss": "dddd, D MMMM YYYY, HH:mm:ss",

  "No agent key yet": "এখনও কোনো এজেন্ট কী নেই",
  "Create a key to connect an AI agent (Claude, Cursor, your own agent…) to this admin panel through its MCP server.":
    "একটি AI এজেন্টকে (Claude, Cursor, আপনার নিজের এজেন্ট…) MCP সার্ভারের মাধ্যমে এই অ্যাডমিন প্যানেলে সংযুক্ত করতে একটি কী তৈরি করুন।",
  Access: "অ্যাক্সেস",
  "Last used": "সর্বশেষ ব্যবহার",
  Expires: "মেয়াদ শেষ",
  "Created {when} by {name}": "তৈরি: {when}, তৈরি করেছেন: {name}",
  "Created {when}": "তৈরি: {when}",
  "All the models": "সব মডেল",
  "No model": "কোনো মডেল নেই",
  "Read and propose actions": "পড়া ও অ্যাকশনের প্রস্তাব দেওয়া",
  "Read only": "শুধু পড়া",
  "Free queries": "মুক্ত কোয়েরি",
  Never: "কখনও না",
  Expired: "মেয়াদোত্তীর্ণ",
  "Actions for {name}": "অ্যাকশন: {name}",
  Revoke: "প্রত্যাহার করুন",
  "Revoke the agent key": "এজেন্ট কী প্রত্যাহার করুন",
  "The agent using “{name}” loses its access at once. This cannot be undone.":
    "“{name}” কী ব্যবহার করা এজেন্টটি সঙ্গে সঙ্গে অ্যাক্সেস হারাবে। এটি পূর্বাবস্থায় ফেরানো যাবে না।",
  "The agent key has been revoked": "এজেন্ট কী প্রত্যাহার করা হয়েছে",

  "No pending request": "অপেক্ষমাণ কোনো অনুরোধ নেই",
  "When an agent asks to run an action, it waits here until someone approves or rejects it.":
    "কোনো এজেন্ট একটি অ্যাকশন চালাতে চাইলে, কেউ সেটি অনুমোদন বা প্রত্যাখ্যান না করা পর্যন্ত তা এখানে অপেক্ষায় থাকে।",
  "Approvals are not available": "অনুমোদন উপলব্ধ নয়",
  "This installation has no agent store: agents can read the data but cannot ask to run actions.":
    "এই ইনস্টলেশনে এজেন্টদের জন্য কোনো স্টোরেজ নেই: এজেন্টরা ডেটা পড়তে পারে, কিন্তু অ্যাকশন চালানোর অনুরোধ করতে পারে না।",
  "{agent} wants to run {action}": "{agent} এই অ্যাকশনটি চালাতে চায়: {action}",
  "Unknown agent": "অজানা এজেন্ট",
  "Waiting for approval": "অনুমোদনের অপেক্ষায়",
  "Your role does not allow you to run this action": "আপনার রোল আপনাকে এই অ্যাকশনটি চালানোর অনুমতি দেয় না",
  Reject: "প্রত্যাখ্যান করুন",
  Approve: "অনুমোদন করুন",
  "Reject the request": "অনুরোধ প্রত্যাখ্যান করুন",
  "“{action}” will not run. The agent is told so.": "“{action}” চালানো হবে না। এজেন্টকে তা জানানো হবে।",
  "Reason (optional)": "কারণ (ঐচ্ছিক)",
  "Approve this action?": "এই অ্যাকশনটি অনুমোদন করবেন?",
  "“{action}” will run now on {count} item, on behalf of the agent “{agent}”.": [
    "“{agent}” এজেন্টের পক্ষ থেকে “{action}” এখনই {count}টি আইটেমে চালানো হবে।",
    "“{agent}” এজেন্টের পক্ষ থেকে “{action}” এখনই {count}টি আইটেমে চালানো হবে।",
  ],
  unknown: "অজানা",
  "Approve and run": "অনুমোদন করে চালান",
  "The action has been approved but failed: {error}": "অ্যাকশনটি অনুমোদিত হয়েছে কিন্তু ব্যর্থ হয়েছে: {error}",
  "unknown error": "অজানা ত্রুটি",
  "The action has been run": "অ্যাকশনটি চালানো হয়েছে",
  "The request has been rejected": "অনুরোধটি প্রত্যাখ্যান করা হয়েছে",

  "No agent activity yet": "এখনও এজেন্টের কোনো অ্যাক্টিভিটি নেই",
  "Every call of an agent is logged here.": "এজেন্টের প্রতিটি কল এখানে লগ করা হয়।",
  When: "সময়",
  Agent: "এজেন্ট",
  Tool: "টুল",
  Result: "ফলাফল",
  Duration: "সময়কাল",
  Success: "সফল",

  // Agent key modals
  "A key lets one AI agent reach this admin panel through its MCP server. Create one key per agent, so each can be revoked on its own.":
    "একটি কী দিয়ে একটি AI এজেন্ট MCP সার্ভারের মাধ্যমে এই অ্যাডমিন প্যানেলে পৌঁছাতে পারে। প্রতিটি এজেন্টের জন্য আলাদা কী তৈরি করুন, যাতে প্রতিটি আলাদাভাবে প্রত্যাহার করা যায়।",
  "Create the key": "কী তৈরি করুন",
  "Shown in the approvals and in the agent activity.": "অনুমোদনে ও এজেন্টের অ্যাক্টিভিটিতে দেখানো হয়।",
  "ex: Support assistant": "যেমন: সাপোর্ট সহকারী",
  Models: "মডেল",
  "The agent reads the data and can ask to run your actions: a human approves each action before it runs. It never edits a record itself.":
    "এজেন্ট ডেটা পড়ে এবং আপনার অ্যাকশন চালানোর অনুরোধ করতে পারে: প্রতিটি অ্যাকশন চালানোর আগে একজন মানুষ তা অনুমোদন করেন। এজেন্ট নিজে কখনও কোনো আইটেম সম্পাদনা করে না।",
  "The agent can only read the data.": "এজেন্ট শুধু ডেটা পড়তে পারে।",
  "The agent writes its own read-only queries (SQL, or an aggregation pipeline with MongoDB): joins and totals in one query. It can read every table and every column of your database, not only your models.":
    "এজেন্ট নিজেই শুধু-পড়ার কোয়েরি লেখে (SQL, অথবা MongoDB-তে অ্যাগ্রিগেশন পাইপলাইন): এক কোয়েরিতেই জয়েন ও মোট হিসাব। এটি শুধু আপনার মডেল নয়, আপনার ডেটাবেসের প্রতিটি টেবিল ও প্রতিটি কলাম পড়তে পারে।",
  "Allow free read-only queries": "শুধু-পড়ার মুক্ত কোয়েরির অনুমতি দিন",
  Expiration: "মেয়াদ",
  "30 days": "30 দিন",
  "90 days": "90 দিন",
  "1 year": "1 বছর",
  "Add this to the MCP settings of your editor (ex: {path}).":
    "এটি আপনার এডিটরের MCP সেটিংসে যোগ করুন (যেমন: {path})।",
  "Run this command in your terminal.": "আপনার টার্মিনালে এই কমান্ডটি চালান।",
  "Add this to {file} (it uses the {bridge} bridge).": "এটি {file} ফাইলে যোগ করুন (এটি {bridge} ব্রিজ ব্যবহার করে)।",
  "Agent key created: {name}": "এজেন্ট কী তৈরি হয়েছে: {name}",
  "I have copied the token": "আমি টোকেনটি কপি করেছি",
  "This token is shown {once}: only its hash is stored. Copy it now and keep it in a safe place.":
    "এই টোকেনটি {once} দেখানো হয়: শুধু এর হ্যাশ সংরক্ষিত থাকে। এখনই কপি করে নিরাপদ জায়গায় রাখুন।",
  "only once": "শুধু একবার",
  "Agent token": "এজেন্ট টোকেন",
  "the agent token": "এজেন্ট টোকেন",
  "Connect your agent": "আপনার এজেন্ট সংযুক্ত করুন",
  "MCP client": "MCP ক্লায়েন্ট",
  "the configuration": "কনফিগারেশন",

  // License
  "{brand} is free for small teams. The Pro license is a one-time purchase, verified on your server: no account, no call to a license server.":
    "ছোট টিমের জন্য {brand} বিনামূল্যে। Pro লাইসেন্স একবারই কিনতে হয় এবং আপনার সার্ভারেই যাচাই হয়: কোনো অ্যাকাউন্ট লাগে না, কোনো লাইসেন্স সার্ভারে কল যায় না।",
  "Current plan": "বর্তমান প্ল্যান",
  Free: "ফ্রি",
  "The license key of this installation is not valid.": "এই ইনস্টলেশনের লাইসেন্স কী বৈধ নয়।",
  "Licensed to": "লাইসেন্সধারী",
  Projects: "প্রজেক্ট",
  Unlimited: "সীমাহীন",
  Validity: "বৈধতা",
  "Never expires, every version included": "মেয়াদ কখনও শেষ হয় না, সব ভার্সন অন্তর্ভুক্ত",
  "Remove the key": "কী সরান",
  "Remove the license key": "লাইসেন্স কী সরান",
  "This admin panel goes back to the free plan: AI agents stop working and the users with a custom role cannot sign in anymore. If your server restricts the admin to some IP addresses, nobody can come in until a key is set in its options. Nothing is deleted, and you can paste the key again at any time.":
    "এই অ্যাডমিন প্যানেলটি ফ্রি প্ল্যানে ফিরে যাবে: AI এজেন্টগুলো কাজ করা বন্ধ করবে এবং কাস্টম রোলের ব্যবহারকারীরা আর সাইন ইন করতে পারবেন না। আপনার সার্ভার যদি অ্যাডমিন প্যানেলকে কিছু IP ঠিকানার মধ্যে সীমাবদ্ধ রাখে, তবে সার্ভারের অপশনে কী সেট না করা পর্যন্ত কেউ প্রবেশ করতে পারবে না। কিছুই মুছে যাবে না, এবং আপনি যেকোনো সময় কী-টি আবার পেস্ট করতে পারবেন।",
  "The license key has been removed": "লাইসেন্স কী সরানো হয়েছে",
  "Replace the key": "কী বদলান",
  "License key": "লাইসেন্স কী",
  "Paste the key you received by email. It can also be set in your code or with an environment variable.":
    "ইমেলে পাওয়া কী-টি পেস্ট করুন। এটি আপনার কোডে বা একটি এনভায়রনমেন্ট ভেরিয়েবল দিয়েও সেট করা যায়।",
  "What Pro unlocks": "Pro-তে যা যা পাওয়া যায়",
  Feature: "ফিচার",
  Included: "অন্তর্ভুক্ত",
  "Not included": "অন্তর্ভুক্ত নয়",
  "Data: create, update, delete, filters, segments, actions, CSV export":
    "ডেটা: তৈরি, আপডেট, মোছা, ফিল্টার, সেগমেন্ট, অ্যাকশন, CSV এক্সপোর্ট",
  "Dashboards and charts, model settings, collaboration":
    "ড্যাশবোর্ড ও চার্ট, মডেলের সেটিংস, কোলাবোরেশন",
  "Unlimited users": "সীমাহীন ব্যবহারকারী",
  "Custom roles (per-model permissions)": "কাস্টম রোল (মডেলভিত্তিক অনুমতি)",
  "AI agents: MCP server, agent keys, human approvals, agent logs":
    "AI এজেন্ট: MCP সার্ভার, এজেন্ট কী, মানুষের অনুমোদন, এজেন্টের লগ",
  "IP restriction: the admin only answers to the addresses you list":
    "IP সীমাবদ্ধতা: অ্যাডমিন প্যানেল শুধু আপনার তালিকাভুক্ত ঠিকানাগুলোকে সাড়া দেয়",
  "Single sign-on: Google, Microsoft, Okta, GitHub, OpenID Connect":
    "সিঙ্গেল সাইন-অন: Google, Microsoft, Okta, GitHub, OpenID Connect",

  // License key form, upgrade notice and dialog
  "Buy a license": "লাইসেন্স কিনুন",
  "The license has been activated": "লাইসেন্স সক্রিয় করা হয়েছে",
  Activate: "সক্রিয় করুন",
  "{feature} is a Pro feature": "{feature}: একটি Pro ফিচার",
  "This is a Pro feature": "এটি একটি Pro ফিচার",
  "This needs a Pro license.": "এর জন্য Pro লাইসেন্স প্রয়োজন।",
  "The license is a one-time purchase, verified offline.": "লাইসেন্স একবারই কিনতে হয় এবং অফলাইনে যাচাই হয়।",
  "Already have a key? Paste it here": "আগে থেকেই কী আছে? এখানে পেস্ট করুন",
  "Ask an admin to activate a license in Settings › License.":
    "সেটিংস › লাইসেন্স থেকে একটি লাইসেন্স সক্রিয় করতে কোনো অ্যাডমিনকে বলুন।",
  "One-time purchase, no subscription. Paste your license key to unlock it":
    "একবারই কিনতে হয়, কোনো সাবস্ক্রিপশন নেই। এটি আনলক করতে আপনার লাইসেন্স কী পেস্ট করুন",
  "Custom roles": "কাস্টম রোল",
  "Decide what each member can see and do: sections, models, operations, and the fields, actions and segments they can use.":
    "প্রতিটি সদস্য কী দেখতে ও করতে পারবেন তা ঠিক করুন: সেকশন, মডেল, অপারেশন, এবং তাঁরা যে ফিল্ড, অ্যাকশন ও সেগমেন্ট ব্যবহার করতে পারবেন।",
  "Single sign-on": "সিঙ্গেল সাইন-অন",
  "Let your team sign in with Google, Microsoft, Okta, GitHub or any OpenID Connect provider.":
    "আপনার টিমকে Google, Microsoft, Okta, GitHub বা যেকোনো OpenID Connect প্রোভাইডার দিয়ে সাইন ইন করতে দিন।",
  "IP restriction": "IP সীমাবদ্ধতা",
  "Restrict the admin panel to the IP addresses you list, such as your office or your VPN.":
    "অ্যাডমিন প্যানেলকে আপনার তালিকাভুক্ত IP ঠিকানাগুলোর মধ্যে সীমাবদ্ধ রাখুন, যেমন আপনার অফিস বা VPN।",
  "An MCP server for your AI agents: scoped agent keys, human approval before an action runs, and a log of everything they did.":
    "আপনার AI এজেন্টদের জন্য একটি MCP সার্ভার: সীমিত অ্যাক্সেসের এজেন্ট কী, অ্যাকশন চালানোর আগে মানুষের অনুমোদন, এবং তারা যা যা করেছে তার লগ।",
  "This key is not valid. Check that you pasted it entirely.":
    "এই কী বৈধ নয়। পুরোটা পেস্ট করেছেন কি না দেখে নিন।",
  "This does not look like a license key. Check that you pasted it entirely.":
    "এটি লাইসেন্স কী বলে মনে হচ্ছে না। পুরোটা পেস্ট করেছেন কি না দেখে নিন।",
  "This license key is not valid.": "এই লাইসেন্স কী বৈধ নয়।",
};
