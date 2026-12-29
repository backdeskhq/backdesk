// Shell of the app, sign-in pages, shared components and helpers
// (src/App.jsx, src/shell, src/auth, src/feedback, src/layout, src/ui, src/helpers)
export default {
  // Screens shown instead of the app (src/App.jsx, src/shell/AppShell.jsx)
  "Add your first user": "اپنا پہلا صارف شامل کریں",
  "{name} is mounted, but nobody can sign in yet. Declare who has access in the options, then restart your server:":
    "{name} نصب ہے، مگر ابھی کوئی سائن ان نہیں کر سکتا۔ آپشنز میں بیان کریں کہ کسے رسائی ہے، پھر اپنا سرور ری اسٹارٹ کریں:",
  "You can also plug your own login with the {auth} option.":
    "آپ {auth} آپشن کے ساتھ اپنا لاگ ان بھی جوڑ سکتے ہیں۔",
  "Sign in to your application first": "پہلے اپنی ایپلیکیشن میں سائن ان کریں",
  "Sign in": "سائن ان کریں",
  "{name} uses the session of your application. Sign in there with an account allowed to open this admin panel.":
    "{name} آپ کی ایپلیکیشن کا سیشن استعمال کرتا ہے۔ وہاں ایسے اکاؤنٹ سے سائن ان کریں جسے یہ ایڈمن پینل کھولنے کی اجازت ہو۔",
  "{name} uses the session of your application. Sign in there with an account allowed to open this admin panel, then reload this page.":
    "{name} آپ کی ایپلیکیشن کا سیشن استعمال کرتا ہے۔ وہاں ایسے اکاؤنٹ سے سائن ان کریں جسے یہ ایڈمن پینل کھولنے کی اجازت ہو، پھر یہ صفحہ دوبارہ لوڈ کریں۔",
  "A Pro license is needed": "Pro لائسنس درکار ہے",
  "Your account has a custom role, and custom roles need a Pro license. Ask an admin of {name} to add a license key.":
    "آپ کے اکاؤنٹ کا کردار حسب ضرورت ہے، اور حسب ضرورت کرداروں کے لیے Pro لائسنس درکار ہے۔ {name} کے کسی ایڈمن سے لائسنس کلید شامل کرنے کو کہیں۔",
  "This admin panel is restricted to some IP addresses ({authorizedIps} option), which needs a Pro license. Until one is set, nobody can come in.":
    "یہ ایڈمن پینل کچھ IP ایڈریسز تک محدود ہے ({authorizedIps} آپشن)، جس کے لیے Pro لائسنس درکار ہے۔ جب تک لائسنس سیٹ نہ ہو، کوئی اندر نہیں آ سکتا۔",
  "Set the key with the {license} option of the server or the {variable} environment variable, or remove {authorizedIps}.":
    "کلید کو سرور کے {license} آپشن یا {variable} environment variable سے سیٹ کریں، یا {authorizedIps} ہٹا دیں۔",
  "The admin panel could not be loaded": "ایڈمن پینل لوڈ نہیں ہو سکا",
  "Close menu": "مینو بند کریں",
  "Open menu": "مینو کھولیں",
  "Nothing to show yet": "ابھی دکھانے کے لیے کچھ نہیں",
  "Your role does not give access to any section of this admin panel. Ask an admin to change it.":
    "آپ کا کردار اس ایڈمن پینل کے کسی حصے تک رسائی نہیں دیتا۔ اسے بدلنے کے لیے کسی ایڈمن سے کہیں۔",
  "Unable to reach the server": "سرور تک رسائی نہیں ہو سکی",

  // Sidebar (src/shell/Sidebar.jsx)
  Updates: "اپ ڈیٹس",
  "All activities": "تمام سرگرمیاں",
  "Data operations": "ڈیٹا کارروائیاں",
  Discussions: "گفتگوئیں",
  Mentions: "ذکر",
  "Log out": "لاگ آؤٹ کریں",
  "Pro license of {email}": "Pro لائسنس: {email}",
  "Licensed to {email}": "لائسنس یافتہ: {email}",
  "Back to app": "ایپ پر واپس",
  "My account": "میرا اکاؤنٹ",
  Main: "مرکزی",
  "Search or jump to…": "تلاش کریں…",

  // Command palette (src/shell/CommandPalette.jsx, src/ui/command.jsx)
  "Command palette": "کمانڈ پیلیٹ",
  "Search or type a command…": "تلاش کریں یا کمانڈ ٹائپ کریں…",
  "No results for “{query}”": "“{query}” کے لیے کوئی نتیجہ نہیں",
  "Search in": "اس میں تلاش کریں",
  "Search “{query}” in {name}": "“{query}” تلاش کریں، اس میں: {name}",
  "Settings › {page}": "ترتیبات › {page}",
  "See the users": "صارفین دیکھیں",
  "Use the system theme": "سسٹم کی تھیم استعمال کریں",
  "Switch to the dark theme": "ڈارک تھیم پر جائیں",
  "Switch to the light theme": "لائٹ تھیم پر جائیں",
  navigate: "نیویگیٹ کریں",
  open: "کھولیں",

  // Theme (src/ui/theme.jsx)
  Theme: "تھیم",
  System: "سسٹم",
  Light: "لائٹ",
  Dark: "ڈارک",

  // Sign-in (src/auth)
  "Powered by {name}": "{name} کی مدد سے",
  Login: "لاگ ان",
  "Log in to {name}": "لاگ ان: {name}",
  "you@company.com": "you@company.com",
  "Log in": "لاگ ان کریں",
  "Continue with {name}": "{name} کے ساتھ جاری رکھیں",
  "Enter your code": "اپنا کوڈ درج کریں",
  "If {email} can sign in with a code, we just sent it. It is valid for 10 minutes.":
    "اگر {email} کوڈ کے ساتھ سائن ان کر سکتا ہے تو ہم نے ابھی کوڈ بھیج دیا ہے۔ یہ 10 منٹ کے لیے کارآمد ہے۔",
  "6-digit code": "6 ہندسوں کا کوڈ",
  "Use another email": "کوئی اور ای میل استعمال کریں",
  "Send a new code": "نیا کوڈ بھیجیں",
  "We send you a code by email, no password needed.": "ہم آپ کو ای میل سے ایک کوڈ بھیجتے ہیں، پاس ورڈ کی ضرورت نہیں۔",
  "Use a password instead": "اس کے بجائے پاس ورڈ استعمال کریں",
  "Email me a code instead": "اس کے بجائے مجھے ای میل سے کوڈ بھیجیں",
  "This account is not allowed to open this admin panel. Ask an admin to add your email address.":
    "اس اکاؤنٹ کو یہ ایڈمن پینل کھولنے کی اجازت نہیں۔ کسی ایڈمن سے اپنا ای میل ایڈریس شامل کرنے کو کہیں۔",
  "Your identity provider has not verified your email address.":
    "آپ کے شناخت فراہم کنندہ نے آپ کے ای میل ایڈریس کی تصدیق نہیں کی۔",
  "Your identity provider did not share an email address.":
    "آپ کے شناخت فراہم کنندہ نے کوئی ای میل ایڈریس فراہم نہیں کیا۔",
  "Sign in with an account of your organization.": "اپنے ادارے کے اکاؤنٹ سے سائن ان کریں۔",
  "This sign-in has expired. Try again.": "اس سائن ان کی میعاد ختم ہو گئی ہے۔ دوبارہ کوشش کریں۔",
  "The answer of your identity provider could not be verified. Try again.":
    "آپ کے شناخت فراہم کنندہ کے جواب کی تصدیق نہیں ہو سکی۔ دوبارہ کوشش کریں۔",
  "The sign-in was cancelled.": "سائن ان منسوخ کر دیا گیا۔",
  "Your identity provider could not be reached. Try again in a moment.":
    "آپ کے شناخت فراہم کنندہ تک رسائی نہیں ہو سکی۔ کچھ دیر بعد دوبارہ کوشش کریں۔",
  "This account needs a Pro license on this admin panel. Ask an admin.":
    "اس اکاؤنٹ کے لیے اس ایڈمن پینل پر Pro لائسنس درکار ہے۔ کسی ایڈمن سے رابطہ کریں۔",
  "This way of signing in is not available.": "سائن ان کا یہ طریقہ دستیاب نہیں۔",
  "Single sign-on is not set up correctly on the server.":
    "سرور پر سنگل سائن آن (SSO) درست طریقے سے سیٹ اپ نہیں ہے۔",

  // Shared components (src/feedback, src/layout, src/ui)
  Breadcrumb: "بریڈ کرمب",
  Dismiss: "بند کریں",
  "Select...": "منتخب کریں...",
  "No options": "کوئی آپشن نہیں",
  "Loading...": "لوڈ ہو رہا ہے...",
  "Create \"{value}\"": "“{value}” بنائیں",

  // Helpers (src/helpers)
  "Copied to the clipboard": "کلپ بورڈ پر کاپی ہو گیا",
  "The text could not be copied": "متن کاپی نہیں ہو سکا",
  "Please confirm": "تصدیق کریں",
  "Are you sure?": "کیا آپ کو یقین ہے؟",
  Confirm: "تصدیق کریں",
  "Your request has been successfully processed": "آپ کی درخواست کامیابی سے مکمل ہو گئی",
  "You are not authorized to execute this action": "آپ کو یہ ایکشن چلانے کی اجازت نہیں",
};
