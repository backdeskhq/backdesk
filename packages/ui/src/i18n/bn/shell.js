// Shell of the app, sign-in pages, shared components and helpers
// (src/App.jsx, src/shell, src/auth, src/feedback, src/layout, src/ui, src/helpers)
export default {
  // Screens shown instead of the app (src/App.jsx, src/shell/AppShell.jsx)
  "Add your first user": "আপনার প্রথম ব্যবহারকারী যোগ করুন",
  "{name} is mounted, but nobody can sign in yet. Declare who has access in the options, then restart your server:":
    "{name} চালু আছে, কিন্তু এখনও কেউ সাইন ইন করতে পারবে না। কাদের অ্যাক্সেস আছে তা অপশনে ডিক্লেয়ার করুন, তারপর আপনার সার্ভার রিস্টার্ট করুন:",
  "You can also plug your own login with the {auth} option.":
    "আপনি {auth} অপশন দিয়ে নিজের লগইন ব্যবস্থাও যুক্ত করতে পারেন।",
  "Sign in to your application first": "আগে আপনার অ্যাপ্লিকেশনে সাইন ইন করুন",
  "Sign in": "সাইন ইন করুন",
  "{name} uses the session of your application. Sign in there with an account allowed to open this admin panel.":
    "{name} আপনার অ্যাপ্লিকেশনের সেশন ব্যবহার করে। এই অ্যাডমিন প্যানেল খোলার অনুমতি আছে এমন একটি অ্যাকাউন্ট দিয়ে সেখানে সাইন ইন করুন।",
  "{name} uses the session of your application. Sign in there with an account allowed to open this admin panel, then reload this page.":
    "{name} আপনার অ্যাপ্লিকেশনের সেশন ব্যবহার করে। এই অ্যাডমিন প্যানেল খোলার অনুমতি আছে এমন একটি অ্যাকাউন্ট দিয়ে সেখানে সাইন ইন করুন, তারপর এই পৃষ্ঠাটি রিলোড করুন।",
  "A Pro license is needed": "একটি Pro লাইসেন্স প্রয়োজন",
  "Your account has a custom role, and custom roles need a Pro license. Ask an admin of {name} to add a license key.":
    "আপনার অ্যাকাউন্টে একটি কাস্টম রোল আছে, আর কাস্টম রোলের জন্য Pro লাইসেন্স প্রয়োজন। একটি লাইসেন্স কী যোগ করতে {name}-এর কোনো অ্যাডমিনকে বলুন।",
  "This admin panel is restricted to some IP addresses ({authorizedIps} option), which needs a Pro license. Until one is set, nobody can come in.":
    "এই অ্যাডমিন প্যানেলটি কিছু IP ঠিকানার মধ্যে সীমাবদ্ধ ({authorizedIps} অপশন), যার জন্য Pro লাইসেন্স প্রয়োজন। লাইসেন্স সেট না করা পর্যন্ত কেউ প্রবেশ করতে পারবে না।",
  "Set the key with the {license} option of the server or the {variable} environment variable, or remove {authorizedIps}.":
    "সার্ভারের {license} অপশন বা {variable} এনভায়রনমেন্ট ভেরিয়েবল দিয়ে কী সেট করুন, অথবা {authorizedIps} সরিয়ে দিন।",
  "The admin panel could not be loaded": "অ্যাডমিন প্যানেল লোড করা যায়নি",
  "Close menu": "মেনু বন্ধ করুন",
  "Open menu": "মেনু খুলুন",
  "Nothing to show yet": "এখনও দেখানোর মতো কিছু নেই",
  "Your role does not give access to any section of this admin panel. Ask an admin to change it.":
    "আপনার রোল এই অ্যাডমিন প্যানেলের কোনো সেকশনে অ্যাক্সেস দেয় না। এটি পরিবর্তন করতে কোনো অ্যাডমিনকে বলুন।",
  "Unable to reach the server": "সার্ভারে সংযোগ করা যাচ্ছে না",

  // Sidebar (src/shell/Sidebar.jsx)
  Updates: "আপডেট",
  "All activities": "সব অ্যাক্টিভিটি",
  "Data operations": "ডেটা অপারেশন",
  Discussions: "আলোচনা",
  Mentions: "মেনশন",
  "Log out": "সাইন আউট করুন",
  "Pro license of {email}": "Pro লাইসেন্স: {email}",
  "Licensed to {email}": "লাইসেন্সধারী: {email}",
  "Back to app": "অ্যাপ্লিকেশনে ফিরে যান",
  "My account": "আমার অ্যাকাউন্ট",
  Main: "প্রধান",
  "Search or jump to…": "খুঁজুন…",

  // Command palette (src/shell/CommandPalette.jsx, src/ui/command.jsx)
  "Command palette": "কমান্ড প্যালেট",
  "Search or type a command…": "খুঁজুন বা একটি কমান্ড লিখুন…",
  "No results for “{query}”": "“{query}” অনুসন্ধানের কোনো ফলাফল নেই",
  "Search in": "যেখানে খুঁজবেন",
  "Search “{query}” in {name}": "“{query}” খুঁজুন ({name})",
  "Settings › {page}": "সেটিংস › {page}",
  "See the users": "ব্যবহারকারীদের দেখুন",
  "Use the system theme": "সিস্টেমের থিম ব্যবহার করুন",
  "Switch to the dark theme": "ডার্ক থিমে যান",
  "Switch to the light theme": "লাইট থিমে যান",
  navigate: "নেভিগেট করুন",
  open: "খুলুন",

  // Theme (src/ui/theme.jsx)
  Theme: "থিম",
  System: "সিস্টেম",
  Light: "লাইট",
  Dark: "ডার্ক",

  // Sign-in (src/auth)
  "Powered by {name}": "{name} দ্বারা চালিত",
  Login: "সাইন ইন",
  "Log in to {name}": "{name}-এ সাইন ইন করুন",
  "you@company.com": "you@company.com",
  "Log in": "সাইন ইন করুন",
  "Continue with {name}": "{name} দিয়ে চালিয়ে যান",
  "Enter your code": "আপনার কোড লিখুন",
  "If {email} can sign in with a code, we just sent it. It is valid for 10 minutes.":
    "{email} ঠিকানাটি কোড দিয়ে সাইন ইন করতে পারলে আমরা এইমাত্র কোডটি পাঠিয়েছি। এটি 10 মিনিট বৈধ থাকবে।",
  "6-digit code": "6 সংখ্যার কোড",
  "Use another email": "অন্য ইমেল ঠিকানা ব্যবহার করুন",
  "Send a new code": "নতুন কোড পাঠান",
  "We send you a code by email, no password needed.": "আমরা আপনাকে ইমেলে একটি কোড পাঠাই, পাসওয়ার্ডের প্রয়োজন নেই।",
  "Use a password instead": "এর বদলে পাসওয়ার্ড ব্যবহার করুন",
  "Email me a code instead": "এর বদলে ইমেলে কোড পাঠান",
  "This account is not allowed to open this admin panel. Ask an admin to add your email address.":
    "এই অ্যাকাউন্টের এই অ্যাডমিন প্যানেল খোলার অনুমতি নেই। আপনার ইমেল ঠিকানা যোগ করতে কোনো অ্যাডমিনকে বলুন।",
  "Your identity provider has not verified your email address.":
    "আপনার আইডেন্টিটি প্রোভাইডার আপনার ইমেল ঠিকানা যাচাই করেনি।",
  "Your identity provider did not share an email address.":
    "আপনার আইডেন্টিটি প্রোভাইডার কোনো ইমেল ঠিকানা দেয়নি।",
  "Sign in with an account of your organization.": "আপনার প্রতিষ্ঠানের একটি অ্যাকাউন্ট দিয়ে সাইন ইন করুন।",
  "This sign-in has expired. Try again.": "এই সাইন ইনের মেয়াদ শেষ হয়ে গেছে। আবার চেষ্টা করুন।",
  "The answer of your identity provider could not be verified. Try again.":
    "আপনার আইডেন্টিটি প্রোভাইডারের উত্তর যাচাই করা যায়নি। আবার চেষ্টা করুন।",
  "The sign-in was cancelled.": "সাইন ইন বাতিল করা হয়েছে।",
  "Your identity provider could not be reached. Try again in a moment.":
    "আপনার আইডেন্টিটি প্রোভাইডারে সংযোগ করা যায়নি। একটু পরে আবার চেষ্টা করুন।",
  "This account needs a Pro license on this admin panel. Ask an admin.":
    "এই অ্যাডমিন প্যানেলে এই অ্যাকাউন্টের জন্য Pro লাইসেন্স প্রয়োজন। কোনো অ্যাডমিনের সাথে যোগাযোগ করুন।",
  "This way of signing in is not available.": "সাইন ইনের এই পদ্ধতিটি উপলব্ধ নয়।",
  "Single sign-on is not set up correctly on the server.":
    "সার্ভারে সিঙ্গেল সাইন-অন (SSO) সঠিকভাবে সেট আপ করা নেই।",

  // Shared components (src/feedback, src/layout, src/ui)
  Breadcrumb: "ব্রেডক্রাম্ব",
  Dismiss: "বন্ধ করুন",
  "Select...": "নির্বাচন করুন...",
  "No options": "কোনো অপশন নেই",
  "Loading...": "লোড হচ্ছে...",
  "Create \"{value}\"": "“{value}” তৈরি করুন",

  // Helpers (src/helpers)
  "Copied to the clipboard": "ক্লিপবোর্ডে কপি হয়েছে",
  "The text could not be copied": "টেক্সটটি কপি করা যায়নি",
  "Please confirm": "নিশ্চিত করুন",
  "Are you sure?": "আপনি কি নিশ্চিত?",
  Confirm: "নিশ্চিত করুন",
  "Your request has been successfully processed": "আপনার অনুরোধটি সফলভাবে সম্পন্ন হয়েছে",
  "You are not authorized to execute this action": "এই অ্যাকশনটি চালানোর অনুমতি আপনার নেই",
};
