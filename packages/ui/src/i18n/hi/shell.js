// Shell of the app, sign-in pages, shared components and helpers
// (src/App.jsx, src/shell, src/auth, src/feedback, src/layout, src/ui, src/helpers)
export default {
  // Screens shown instead of the app (src/App.jsx, src/shell/AppShell.jsx)
  "Add your first user": "अपना पहला उपयोगकर्ता जोड़ें",
  "{name} is mounted, but nobody can sign in yet. Declare who has access in the options, then restart your server:":
    "{name} माउंट हो गया है, लेकिन अभी कोई साइन इन नहीं कर सकता। विकल्पों में घोषित करें कि किसे एक्सेस है, फिर अपना सर्वर रीस्टार्ट करें:",
  "You can also plug your own login with the {auth} option.":
    "आप {auth} विकल्प से अपना खुद का लॉगिन भी जोड़ सकते हैं।",
  "Sign in to your application first": "पहले अपने एप्लिकेशन में साइन इन करें",
  "Sign in": "साइन इन करें",
  "{name} uses the session of your application. Sign in there with an account allowed to open this admin panel.":
    "{name} आपके एप्लिकेशन का सेशन इस्तेमाल करता है। वहां ऐसे खाते से साइन इन करें जिसे यह एडमिन पैनल खोलने की अनुमति हो।",
  "{name} uses the session of your application. Sign in there with an account allowed to open this admin panel, then reload this page.":
    "{name} आपके एप्लिकेशन का सेशन इस्तेमाल करता है। वहां ऐसे खाते से साइन इन करें जिसे यह एडमिन पैनल खोलने की अनुमति हो, फिर यह पेज रीलोड करें।",
  "A Pro license is needed": "Pro लाइसेंस ज़रूरी है",
  "Your account has a custom role, and custom roles need a Pro license. Ask an admin of {name} to add a license key.":
    "आपके खाते की भूमिका कस्टम है, और कस्टम भूमिकाओं के लिए Pro लाइसेंस ज़रूरी है। {name} के किसी एडमिन से लाइसेंस कुंजी जोड़ने के लिए कहें।",
  "This admin panel is restricted to some IP addresses ({authorizedIps} option), which needs a Pro license. Until one is set, nobody can come in.":
    "यह एडमिन पैनल कुछ IP पतों तक सीमित है ({authorizedIps} विकल्प), जिसके लिए Pro लाइसेंस ज़रूरी है। जब तक लाइसेंस सेट नहीं होता, कोई अंदर नहीं आ सकता।",
  "Set the key with the {license} option of the server or the {variable} environment variable, or remove {authorizedIps}.":
    "सर्वर के {license} विकल्प या {variable} एनवायरनमेंट वेरिएबल से कुंजी सेट करें, या {authorizedIps} हटा दें।",
  "The admin panel could not be loaded": "एडमिन पैनल लोड नहीं हो सका",
  "Close menu": "मेन्यू बंद करें",
  "Open menu": "मेन्यू खोलें",
  "Nothing to show yet": "अभी दिखाने के लिए कुछ नहीं है",
  "Your role does not give access to any section of this admin panel. Ask an admin to change it.":
    "आपकी भूमिका इस एडमिन पैनल के किसी भी सेक्शन का एक्सेस नहीं देती। इसे बदलने के लिए किसी एडमिन से कहें।",
  "Unable to reach the server": "सर्वर से संपर्क नहीं हो पा रहा है",

  // Sidebar (src/shell/Sidebar.jsx)
  Updates: "अपडेट",
  "All activities": "सभी गतिविधियां",
  "Data operations": "डेटा ऑपरेशन",
  Discussions: "चर्चाएं",
  Mentions: "उल्लेख",
  "Log out": "लॉग आउट करें",
  "Pro license of {email}": "{email} का Pro लाइसेंस",
  "Licensed to {email}": "लाइसेंसधारक: {email}",
  "Back to app": "ऐप पर वापस जाएं",
  "My account": "मेरा खाता",
  Main: "मुख्य",
  "Search or jump to…": "खोजें या सीधे जाएं…",

  // Command palette (src/shell/CommandPalette.jsx, src/ui/command.jsx)
  "Command palette": "कमांड पैलेट",
  "Search or type a command…": "खोजें या कोई कमांड लिखें…",
  "No results for “{query}”": "“{query}” के लिए कोई नतीजा नहीं मिला",
  "Search in": "इसमें खोजें",
  "Search “{query}” in {name}": "“{query}” खोजें: {name}",
  "Settings › {page}": "सेटिंग्स › {page}",
  "See the users": "उपयोगकर्ता देखें",
  "Use the system theme": "सिस्टम थीम इस्तेमाल करें",
  "Switch to the dark theme": "डार्क थीम पर जाएं",
  "Switch to the light theme": "लाइट थीम पर जाएं",
  navigate: "नेविगेट करें",
  open: "खोलें",

  // Theme (src/ui/theme.jsx)
  Theme: "थीम",
  System: "सिस्टम",
  Light: "लाइट",
  Dark: "डार्क",

  // Sign-in (src/auth)
  "Powered by {name}": "{name} द्वारा संचालित",
  Login: "लॉगिन",
  "Log in to {name}": "{name} में लॉग इन करें",
  "you@company.com": "aap@company.com",
  "Log in": "लॉग इन करें",
  "Continue with {name}": "{name} के साथ जारी रखें",
  "Enter your code": "अपना कोड डालें",
  "If {email} can sign in with a code, we just sent it. It is valid for 10 minutes.":
    "अगर {email} कोड से साइन इन कर सकता है, तो हमने कोड अभी भेज दिया है। यह 10 मिनट तक मान्य है।",
  "6-digit code": "6 अंकों का कोड",
  "Use another email": "दूसरा ईमेल पता इस्तेमाल करें",
  "Send a new code": "नया कोड भेजें",
  "We send you a code by email, no password needed.": "हम आपको ईमेल से एक कोड भेजते हैं, पासवर्ड की ज़रूरत नहीं।",
  "Use a password instead": "इसके बजाय पासवर्ड इस्तेमाल करें",
  "Email me a code instead": "इसके बजाय मुझे ईमेल से कोड भेजें",
  "This account is not allowed to open this admin panel. Ask an admin to add your email address.":
    "इस खाते को यह एडमिन पैनल खोलने की अनुमति नहीं है। किसी एडमिन से अपना ईमेल पता जोड़ने के लिए कहें।",
  "Your identity provider has not verified your email address.":
    "आपके आइडेंटिटी प्रोवाइडर ने आपके ईमेल पते की पुष्टि नहीं की है।",
  "Your identity provider did not share an email address.":
    "आपके आइडेंटिटी प्रोवाइडर ने कोई ईमेल पता शेयर नहीं किया।",
  "Sign in with an account of your organization.": "अपने संगठन के खाते से साइन इन करें।",
  "This sign-in has expired. Try again.": "इस साइन-इन की समय-सीमा खत्म हो गई है। फिर से कोशिश करें।",
  "The answer of your identity provider could not be verified. Try again.":
    "आपके आइडेंटिटी प्रोवाइडर के जवाब की पुष्टि नहीं हो सकी। फिर से कोशिश करें।",
  "The sign-in was cancelled.": "साइन-इन रद्द कर दिया गया।",
  "Your identity provider could not be reached. Try again in a moment.":
    "आपके आइडेंटिटी प्रोवाइडर से संपर्क नहीं हो सका। थोड़ी देर में फिर से कोशिश करें।",
  "This account needs a Pro license on this admin panel. Ask an admin.":
    "इस खाते के लिए इस एडमिन पैनल पर Pro लाइसेंस ज़रूरी है। किसी एडमिन से संपर्क करें।",
  "This way of signing in is not available.": "साइन इन करने का यह तरीका उपलब्ध नहीं है।",
  "Single sign-on is not set up correctly on the server.":
    "सर्वर पर सिंगल साइन-ऑन (SSO) सही तरह से सेट अप नहीं है।",

  // Shared components (src/feedback, src/layout, src/ui)
  Breadcrumb: "ब्रेडक्रंब",
  Dismiss: "बंद करें",
  "Select...": "चुनें...",
  "No options": "कोई विकल्प नहीं",
  "Loading...": "लोड हो रहा है...",
  "Create \"{value}\"": "“{value}” बनाएं",

  // Helpers (src/helpers)
  "Copied to the clipboard": "क्लिपबोर्ड पर कॉपी हो गया",
  "The text could not be copied": "टेक्स्ट कॉपी नहीं हो सका",
  "Please confirm": "कृपया पुष्टि करें",
  "Are you sure?": "क्या आप वाकई ऐसा करना चाहते हैं?",
  Confirm: "पुष्टि करें",
  "Your request has been successfully processed": "आपका अनुरोध पूरा कर दिया गया है",
  "You are not authorized to execute this action": "आपको यह कार्रवाई चलाने की अनुमति नहीं है",
};
