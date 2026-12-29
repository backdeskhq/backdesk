// Settings and license screens (src/settings, src/license)
export default {
  // Layout and routes

  // General
  "Name and logo of this admin panel, visible by all its users. They are the {name} and {logo} options of your server: change them in your code and deploy, they are the same in every environment.":
    "इस एडमिन पैनल का नाम और लोगो, जो इसके सभी उपयोगकर्ताओं को दिखते हैं। ये आपके सर्वर के {name} और {logo} विकल्प हैं: इन्हें अपने कोड में बदलें और डिप्लॉय करें, ये हर एनवायरनमेंट में एक जैसे रहते हैं।",
  Name: "नाम",
  "Shown in the sidebar, the login page and the browser tab.":
    "साइडबार, लॉगिन पेज और ब्राउज़र टैब में दिखता है।",
  Logo: "लोगो",
  "Shown next to the name.": "नाम के बगल में दिखता है।",
  "No logo: the first letter of the name is shown.": "कोई लोगो नहीं: नाम का पहला अक्षर दिखाया जाता है।",
  Installation: "इंस्टॉलेशन",
  "Everything is stored in your own database. Nothing leaves your server.":
    "सब कुछ आपके अपने डेटाबेस में स्टोर होता है। आपके सर्वर से बाहर कुछ नहीं जाता।",
  Database: "डेटाबेस",
  Package: "पैकेज",

  // Users
  "People who can open {app}. The list is the {option} option of your server: change it in your code and deploy, it is the same in every environment.":
    "वे लोग जो {app} खोल सकते हैं। यह सूची आपके सर्वर का {option} विकल्प है: इसे अपने कोड में बदलें और डिप्लॉय करें, यह हर एनवायरनमेंट में एक जैसी रहती है।",
  "People who can open {app}. They sign in through your application, which also gives them their role. They appear here the first time they come.":
    "वे लोग जो {app} खोल सकते हैं। वे आपके एप्लिकेशन के ज़रिए साइन इन करते हैं, जो उन्हें उनकी भूमिका भी देता है। पहली बार आने पर वे यहां दिखने लगते हैं।",
  Role: "भूमिका",
  "Sign-in": "साइन-इन",
  Status: "स्थिति",
  "Cannot sign in": "साइन इन नहीं कर सकते",
  Active: "सक्रिय",
  "Email code": "ईमेल कोड",
  You: "आप",

  // Roles
  "A custom role defines what its users can see and do: sections, models and operations. Roles are the {option} option of your server, the same in every environment. Admins always have full access.":
    "कस्टम भूमिका तय करती है कि उसके उपयोगकर्ता क्या देख और कर सकते हैं: सेक्शन, मॉडल और ऑपरेशन। भूमिकाएं आपके सर्वर का {option} विकल्प हैं, जो हर एनवायरनमेंट में एक जैसा रहता है। एडमिन के पास हमेशा पूरा एक्सेस होता है।",
  "Without a custom role, a member sees all the data and dashboards, and has no access to the settings.":
    "कस्टम भूमिका के बिना, सदस्य को सारा डेटा और सभी डैशबोर्ड दिखते हैं, और उसे सेटिंग्स का एक्सेस नहीं होता।",
  "The users of the roles below cannot sign in without the license.":
    "नीचे दी गई भूमिकाओं के उपयोगकर्ता लाइसेंस के बिना साइन इन नहीं कर सकते।",
  "No custom role yet": "अभी तक कोई कस्टम भूमिका नहीं",
  "Members see all the data and dashboards. Declare a role in the “roles” option of your server to limit what some users can see and do, then give it to them in “users”.":
    "सदस्यों को सारा डेटा और सभी डैशबोर्ड दिखते हैं। कुछ उपयोगकर्ता क्या देख और कर सकते हैं, इसे सीमित करने के लिए अपने सर्वर के “roles” विकल्प में एक भूमिका घोषित करें, फिर “users” में उन्हें वह भूमिका दें।",
  "No section": "कोई सेक्शन नहीं",
  "Dashboards: all": "डैशबोर्ड: सभी",
  "Dashboards: none": "डैशबोर्ड: कोई नहीं",
  "Dashboards: none, except {list}": "डैशबोर्ड: कोई नहीं, {list} को छोड़कर",
  "Dashboards: all, without {list}": "डैशबोर्ड: सभी, {list} को छोड़कर",
  "This role gives access to no model.": "यह भूमिका किसी भी मॉडल का एक्सेस नहीं देती।",
  Model: "मॉडल",
  Update: "अपडेट करें",
  Segments: "सेगमेंट",

  // Scope of an operation
  "Operation settings": "ऑपरेशन की सेटिंग्स",
  Scope: "दायरा",
  "Only some of them": "केवल कुछ",
  "Nothing to select on this model.": "इस मॉडल पर चुनने के लिए कुछ नहीं है।",

  // AI agents
  "Let your AI agents work in this admin panel, under your control.":
    "अपने AI एजेंटों को इस एडमिन पैनल में, अपने नियंत्रण में काम करने दें।",
  "An MCP server mounted next to this admin panel: nothing to host, no data sent to a third party.":
    "इस एडमिन पैनल के साथ माउंट किया गया MCP सर्वर: कुछ होस्ट नहीं करना, कोई डेटा किसी तीसरे पक्ष को नहीं भेजा जाता।",
  "Agent keys limited to some models, read only or not, revocable at once.":
    "कुछ मॉडल तक सीमित एजेंट कुंजियां, केवल पढ़ने के लिए या नहीं, जिन्हें तुरंत निरस्त किया जा सकता है।",
  "Actions asked by an agent wait for the approval of a human.":
    "एजेंट की मांगी गई कार्रवाइयां किसी इंसान की स्वीकृति का इंतज़ार करती हैं।",
  "A log of every call made by an agent.": "एजेंट के किए गए हर कॉल का लॉग।",
  "Agents connect to the MCP server of this admin panel with a key. They see what their key allows, and a human approves the actions they ask to run.":
    "एजेंट एक कुंजी से इस एडमिन पैनल के MCP सर्वर से जुड़ते हैं। उन्हें वही दिखता है जिसकी अनुमति उनकी कुंजी देती है, और जो कार्रवाइयां वे चलाने को कहते हैं उन्हें कोई इंसान स्वीकृत करता है।",
  Refresh: "रीफ़्रेश करें",
  "New agent key": "नई एजेंट कुंजी",
  "The MCP server is not available on this installation.": "इस इंस्टॉलेशन पर MCP सर्वर उपलब्ध नहीं है।",
  "MCP endpoint": "MCP एंडपॉइंट",
  "the MCP endpoint": "MCP एंडपॉइंट",
  Section: "सेक्शन",
  "Agent keys": "एजेंट कुंजियां",
  "Pending approvals": "लंबित स्वीकृतियां",
  "dddd, MMMM Do YYYY, HH:mm:ss": "dddd, D MMMM YYYY, HH:mm:ss",

  "No agent key yet": "अभी तक कोई एजेंट कुंजी नहीं",
  "Create a key to connect an AI agent (Claude, Cursor, your own agent…) to this admin panel through its MCP server.":
    "किसी AI एजेंट (Claude, Cursor, आपका अपना एजेंट…) को इस एडमिन पैनल के MCP सर्वर के ज़रिए इससे जोड़ने के लिए एक कुंजी बनाएं।",
  Access: "एक्सेस",
  "Last used": "पिछला उपयोग",
  Expires: "समाप्ति",
  "Created {when} by {name}": "{when} बनाई गई, {name} द्वारा",
  "Created {when}": "{when} बनाई गई",
  "All the models": "सभी मॉडल",
  "No model": "कोई मॉडल नहीं",
  "Read and propose actions": "पढ़ना और कार्रवाइयां प्रस्तावित करना",
  "Read only": "केवल पढ़ने के लिए",
  "Free queries": "फ़्री-फ़ॉर्म क्वेरी",
  Never: "कभी नहीं",
  Expired: "समय-सीमा समाप्त",
  "Actions for {name}": "कार्रवाइयां: {name}",
  Revoke: "निरस्त करें",
  "Revoke the agent key": "एजेंट कुंजी निरस्त करें",
  "The agent using “{name}” loses its access at once. This cannot be undone.":
    "“{name}” इस्तेमाल करने वाले एजेंट का एक्सेस तुरंत खत्म हो जाता है। इसे वापस नहीं किया जा सकता।",
  "The agent key has been revoked": "एजेंट कुंजी निरस्त कर दी गई है",

  "No pending request": "कोई लंबित अनुरोध नहीं",
  "When an agent asks to run an action, it waits here until someone approves or rejects it.":
    "जब कोई एजेंट कोई कार्रवाई चलाने को कहता है, तो वह यहां तब तक इंतज़ार करती है जब तक कोई उसे स्वीकृत या अस्वीकार नहीं करता।",
  "Approvals are not available": "स्वीकृतियां उपलब्ध नहीं हैं",
  "This installation has no agent store: agents can read the data but cannot ask to run actions.":
    "इस इंस्टॉलेशन में एजेंटों के लिए कोई स्टोरेज नहीं है: एजेंट डेटा पढ़ सकते हैं, लेकिन कार्रवाइयां चलाने को नहीं कह सकते।",
  "{agent} wants to run {action}": "{agent} यह कार्रवाई चलाना चाहता है: {action}",
  "Unknown agent": "अज्ञात एजेंट",
  "Waiting for approval": "स्वीकृति का इंतज़ार है",
  "Your role does not allow you to run this action": "आपकी भूमिका आपको यह कार्रवाई चलाने की अनुमति नहीं देती",
  Reject: "अस्वीकार करें",
  Approve: "स्वीकृत करें",
  "Reject the request": "अनुरोध अस्वीकार करें",
  "“{action}” will not run. The agent is told so.": "कार्रवाई “{action}” नहीं चलाई जाएगी। एजेंट को यह बता दिया जाता है।",
  "Reason (optional)": "कारण (वैकल्पिक)",
  "Approve this action?": "यह कार्रवाई स्वीकृत करें?",
  "“{action}” will run now on {count} item, on behalf of the agent “{agent}”.": [
    "कार्रवाई “{action}” अभी {count} आइटम पर, एजेंट “{agent}” की ओर से चलाई जाएगी।",
    "कार्रवाई “{action}” अभी {count} आइटम पर, एजेंट “{agent}” की ओर से चलाई जाएगी।",
  ],
  unknown: "अज्ञात",
  "Approve and run": "स्वीकृत करें और चलाएं",
  "The action has been approved but failed: {error}": "कार्रवाई स्वीकृत हो गई, लेकिन विफल रही: {error}",
  "unknown error": "अज्ञात त्रुटि",
  "The action has been run": "कार्रवाई चला दी गई है",
  "The request has been rejected": "अनुरोध अस्वीकार कर दिया गया है",

  "No agent activity yet": "अभी तक एजेंटों की कोई गतिविधि नहीं",
  "Every call of an agent is logged here.": "एजेंट का हर कॉल यहां लॉग किया जाता है।",
  When: "समय",
  Agent: "एजेंट",
  Tool: "टूल",
  Result: "नतीजा",
  Duration: "अवधि",
  Success: "सफल",

  // Agent key modals
  "A key lets one AI agent reach this admin panel through its MCP server. Create one key per agent, so each can be revoked on its own.":
    "एक कुंजी किसी एक AI एजेंट को इस एडमिन पैनल के MCP सर्वर के ज़रिए इस तक पहुंचने देती है। हर एजेंट के लिए अलग कुंजी बनाएं, ताकि हर कुंजी को अलग से निरस्त किया जा सके।",
  "Create the key": "कुंजी बनाएं",
  "Shown in the approvals and in the agent activity.": "स्वीकृतियों और एजेंटों की गतिविधि में दिखता है।",
  "ex: Support assistant": "उदा.: सपोर्ट असिस्टेंट",
  Models: "मॉडल",
  "The agent reads the data and can ask to run your actions: a human approves each action before it runs. It never edits a record itself.":
    "एजेंट डेटा पढ़ता है और आपकी कार्रवाइयां चलाने को कह सकता है: हर कार्रवाई को चलने से पहले कोई इंसान स्वीकृत करता है। एजेंट खुद कभी किसी आइटम को संपादित नहीं करता।",
  "The agent can only read the data.": "एजेंट केवल डेटा पढ़ सकता है।",
  "The agent writes its own read-only queries (SQL, or an aggregation pipeline with MongoDB): joins and totals in one query. It can read every table and every column of your database, not only your models.":
    "एजेंट अपनी खुद की, केवल पढ़ने वाली क्वेरी लिखता है (SQL, या MongoDB के साथ एग्रीगेशन पाइपलाइन): एक ही क्वेरी में जॉइन और टोटल। वह आपके डेटाबेस की हर टेबल और हर कॉलम पढ़ सकता है, केवल आपके मॉडल नहीं।",
  "Allow free read-only queries": "केवल पढ़ने वाली फ़्री-फ़ॉर्म क्वेरी की अनुमति दें",
  Expiration: "समाप्ति",
  "30 days": "30 दिन",
  "90 days": "90 दिन",
  "1 year": "1 साल",
  "Add this to the MCP settings of your editor (ex: {path}).":
    "इसे अपने एडिटर की MCP सेटिंग्स में जोड़ें (उदा.: {path})।",
  "Run this command in your terminal.": "यह कमांड अपने टर्मिनल में चलाएं।",
  "Add this to {file} (it uses the {bridge} bridge).": "इसे {file} में जोड़ें (यह {bridge} ब्रिज इस्तेमाल करता है)।",
  "Agent key created: {name}": "एजेंट कुंजी बन गई: {name}",
  "I have copied the token": "मैंने टोकन कॉपी कर लिया है",
  "This token is shown {once}: only its hash is stored. Copy it now and keep it in a safe place.":
    "यह टोकन {once} दिखाया जाता है: केवल इसका हैश स्टोर किया जाता है। इसे अभी कॉपी करें और किसी सुरक्षित जगह पर रखें।",
  "only once": "केवल एक बार",
  "Agent token": "एजेंट टोकन",
  "the agent token": "एजेंट टोकन",
  "Connect your agent": "अपना एजेंट कनेक्ट करें",
  "MCP client": "MCP क्लाइंट",
  "the configuration": "कॉन्फ़िगरेशन",

  // License
  "{brand} is free for small teams. The Pro license is a one-time purchase, verified on your server: no account, no call to a license server.":
    "{brand} छोटी टीमों के लिए मुफ़्त है। Pro लाइसेंस एक बार की खरीद है, जिसकी जांच आपके सर्वर पर होती है: न कोई खाता, न किसी लाइसेंस सर्वर को कोई कॉल।",
  "Current plan": "मौजूदा प्लान",
  Free: "मुफ़्त",
  "The license key of this installation is not valid.": "इस इंस्टॉलेशन की लाइसेंस कुंजी मान्य नहीं है।",
  "Licensed to": "लाइसेंसधारक",
  Projects: "प्रोजेक्ट",
  Unlimited: "असीमित",
  Validity: "वैधता",
  "Never expires, every version included": "कभी समाप्त नहीं होता, हर वर्शन शामिल है",
  "Remove the key": "कुंजी हटाएं",
  "Remove the license key": "लाइसेंस कुंजी हटाएं",
  "This admin panel goes back to the free plan: AI agents stop working and the users with a custom role cannot sign in anymore. If your server restricts the admin to some IP addresses, nobody can come in until a key is set in its options. Nothing is deleted, and you can paste the key again at any time.":
    "यह एडमिन पैनल मुफ़्त प्लान पर लौट जाता है: AI एजेंट काम करना बंद कर देते हैं और कस्टम भूमिका वाले उपयोगकर्ता अब साइन इन नहीं कर सकते। अगर आपका सर्वर एडमिन को कुछ IP पतों तक सीमित रखता है, तो जब तक उसके विकल्पों में कुंजी सेट नहीं होती, कोई अंदर नहीं आ सकता। कुछ भी हटाया नहीं जाता, और आप कुंजी को कभी भी दोबारा पेस्ट कर सकते हैं।",
  "The license key has been removed": "लाइसेंस कुंजी हटा दी गई है",
  "Replace the key": "कुंजी बदलें",
  "License key": "लाइसेंस कुंजी",
  "Paste the key you received by email. It can also be set in your code or with an environment variable.":
    "ईमेल से मिली कुंजी पेस्ट करें। इसे आपके कोड में या किसी एनवायरनमेंट वेरिएबल से भी सेट किया जा सकता है।",
  "What Pro unlocks": "Pro से क्या अनलॉक होता है",
  Feature: "सुविधा",
  Included: "शामिल",
  "Not included": "शामिल नहीं",
  "Data: create, update, delete, filters, segments, actions, CSV export":
    "डेटा: बनाना, अपडेट करना, हटाना, फ़िल्टर, सेगमेंट, कार्रवाइयां, CSV एक्सपोर्ट",
  "Dashboards and charts, model settings, collaboration":
    "डैशबोर्ड और चार्ट, मॉडल की सेटिंग्स, सहयोग",
  "Unlimited users": "असीमित उपयोगकर्ता",
  "Custom roles (per-model permissions)": "कस्टम भूमिकाएं (हर मॉडल के लिए अलग अनुमतियां)",
  "AI agents: MCP server, agent keys, human approvals, agent logs":
    "AI एजेंट: MCP सर्वर, एजेंट कुंजियां, इंसान की स्वीकृति, एजेंटों के लॉग",
  "IP restriction: the admin only answers to the addresses you list":
    "IP प्रतिबंध: एडमिन केवल आपकी सूची के पतों को जवाब देता है",
  "Single sign-on: Google, Microsoft, Okta, GitHub, OpenID Connect":
    "सिंगल साइन-ऑन: Google, Microsoft, Okta, GitHub, OpenID Connect",

  // License key form, upgrade notice and dialog
  "Buy a license": "लाइसेंस खरीदें",
  "The license has been activated": "लाइसेंस सक्रिय कर दिया गया है",
  Activate: "सक्रिय करें",
  "{feature} is a Pro feature": "{feature}: एक Pro सुविधा",
  "This is a Pro feature": "यह एक Pro सुविधा है",
  "This needs a Pro license.": "इसके लिए Pro लाइसेंस ज़रूरी है।",
  "The license is a one-time purchase, verified offline.": "लाइसेंस एक बार की खरीद है, जिसकी जांच ऑफ़लाइन होती है।",
  "Already have a key? Paste it here": "क्या आपके पास पहले से कुंजी है? उसे यहां पेस्ट करें",
  "Ask an admin to activate a license in Settings › License.":
    "किसी एडमिन से सेटिंग्स › लाइसेंस में लाइसेंस सक्रिय करने के लिए कहें।",
  "One-time purchase, no subscription. Paste your license key to unlock it":
    "एक बार की खरीद, कोई सब्सक्रिप्शन नहीं। इसे अनलॉक करने के लिए अपनी लाइसेंस कुंजी पेस्ट करें",
  "Custom roles": "कस्टम भूमिकाएं",
  "Decide what each member can see and do: sections, models, operations, and the fields, actions and segments they can use.":
    "तय करें कि हर सदस्य क्या देख और कर सकता है: सेक्शन, मॉडल, ऑपरेशन, और वे फ़ील्ड, कार्रवाइयां और सेगमेंट जिन्हें वह इस्तेमाल कर सकता है।",
  "Single sign-on": "सिंगल साइन-ऑन",
  "Let your team sign in with Google, Microsoft, Okta, GitHub or any OpenID Connect provider.":
    "अपनी टीम को Google, Microsoft, Okta, GitHub या किसी भी OpenID Connect प्रोवाइडर से साइन इन करने दें।",
  "IP restriction": "IP प्रतिबंध",
  "Restrict the admin panel to the IP addresses you list, such as your office or your VPN.":
    "एडमिन पैनल को अपनी सूची के IP पतों तक सीमित करें, जैसे आपका ऑफ़िस या आपका VPN।",
  "An MCP server for your AI agents: scoped agent keys, human approval before an action runs, and a log of everything they did.":
    "आपके AI एजेंटों के लिए MCP सर्वर: सीमित दायरे वाली एजेंट कुंजियां, कार्रवाई चलने से पहले इंसान की स्वीकृति, और उनके किए हर काम का लॉग।",
  "This key is not valid. Check that you pasted it entirely.":
    "यह कुंजी मान्य नहीं है। जांचें कि आपने इसे पूरा पेस्ट किया है।",
  "This does not look like a license key. Check that you pasted it entirely.":
    "यह लाइसेंस कुंजी जैसी नहीं लगती। जांचें कि आपने इसे पूरा पेस्ट किया है।",
  "This license key is not valid.": "यह लाइसेंस कुंजी मान्य नहीं है।",
};
