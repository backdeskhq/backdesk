// Shell of the app, sign-in pages, shared components and helpers
// (src/App.jsx, src/shell, src/auth, src/feedback, src/layout, src/ui, src/helpers)
export default {
  // Screens shown instead of the app (src/App.jsx, src/shell/AppShell.jsx)
  "Add your first user": "إضافة أول مستخدم",
  "{name} is mounted, but nobody can sign in yet. Declare who has access in the options, then restart your server:":
    "تم تركيب {name}، لكن لا أحد يستطيع تسجيل الدخول بعد. يُرجى تعريف من يملك حق الوصول في الخيارات، ثم إعادة تشغيل الخادم:",
  "You can also plug your own login with the {auth} option.":
    "يمكنك أيضًا ربط نظام تسجيل الدخول الخاص بك عبر الخيار {auth}.",
  "Sign in to your application first": "يُرجى تسجيل الدخول إلى تطبيقك أولًا",
  "Sign in": "تسجيل الدخول",
  "{name} uses the session of your application. Sign in there with an account allowed to open this admin panel.":
    "يستخدم {name} جلسة تطبيقك. يُرجى تسجيل الدخول هناك بحساب مصرَّح له بفتح لوحة الإدارة هذه.",
  "{name} uses the session of your application. Sign in there with an account allowed to open this admin panel, then reload this page.":
    "يستخدم {name} جلسة تطبيقك. يُرجى تسجيل الدخول هناك بحساب مصرَّح له بفتح لوحة الإدارة هذه، ثم إعادة تحميل هذه الصفحة.",
  "A Pro license is needed": "يلزم ترخيص Pro",
  "Your account has a custom role, and custom roles need a Pro license. Ask an admin of {name} to add a license key.":
    "لحسابك دور مخصَّص، والأدوار المخصَّصة تتطلب ترخيص Pro. يُرجى طلب إضافة مفتاح ترخيص من أحد مشرفي {name}.",
  "This admin panel is restricted to some IP addresses ({authorizedIps} option), which needs a Pro license. Until one is set, nobody can come in.":
    "لوحة الإدارة هذه مقصورة على بعض عناوين IP (الخيار {authorizedIps})، وهذا يتطلب ترخيص Pro. إلى أن يُضبط ترخيص، لا يستطيع أحد الدخول.",
  "Set the key with the {license} option of the server or the {variable} environment variable, or remove {authorizedIps}.":
    "يُرجى ضبط المفتاح عبر الخيار {license} في الخادم أو متغير البيئة {variable}، أو إزالة {authorizedIps}.",
  "The admin panel could not be loaded": "تعذّر تحميل لوحة الإدارة",
  "Close menu": "إغلاق القائمة",
  "Open menu": "فتح القائمة",
  "Nothing to show yet": "لا شيء للعرض بعد",
  "Your role does not give access to any section of this admin panel. Ask an admin to change it.":
    "دورك لا يتيح الوصول إلى أي قسم من لوحة الإدارة هذه. يُرجى طلب تغييره من أحد المشرفين.",
  "Unable to reach the server": "تعذّر الوصول إلى الخادم",

  // Sidebar (src/shell/Sidebar.jsx)
  Updates: "المستجدات",
  "All activities": "كل الأنشطة",
  "Data operations": "عمليات البيانات",
  Discussions: "النقاشات",
  Mentions: "الإشارات",
  "Log out": "تسجيل الخروج",
  "Pro license of {email}": "ترخيص Pro باسم {email}",
  "Licensed to {email}": "الترخيص باسم {email}",
  "Back to app": "العودة إلى التطبيق",
  "My account": "حسابي",
  Main: "الرئيسية",
  "Search or jump to…": "بحث…",

  // Command palette (src/shell/CommandPalette.jsx, src/ui/command.jsx)
  "Command palette": "لوحة الأوامر",
  "Search or type a command…": "بحث أو كتابة أمر…",
  "No results for “{query}”": "لا نتائج عن «{query}»",
  "Search in": "البحث في",
  "Search “{query}” in {name}": "البحث عن «{query}» في: {name}",
  "Settings › {page}": "الإعدادات › {page}",
  "See the users": "عرض المستخدمين",
  "Use the system theme": "استخدام مظهر النظام",
  "Switch to the dark theme": "التبديل إلى المظهر الداكن",
  "Switch to the light theme": "التبديل إلى المظهر الفاتح",
  navigate: "تنقّل",
  open: "فتح",

  // Theme (src/ui/theme.jsx)
  Theme: "المظهر",
  System: "النظام",
  Light: "فاتح",
  Dark: "داكن",

  // Sign-in (src/auth)
  "Powered by {name}": "مدعوم من {name}",
  Login: "تسجيل الدخول",
  "Log in to {name}": "تسجيل الدخول إلى {name}",
  "you@company.com": "you@company.com",
  "Log in": "تسجيل الدخول",
  "Continue with {name}": "المتابعة باستخدام {name}",
  "Enter your code": "إدخال الرمز",
  "If {email} can sign in with a code, we just sent it. It is valid for 10 minutes.":
    "إذا كان بإمكان {email} تسجيل الدخول برمز، فقد أرسلناه للتو. الرمز صالح لمدة 10 دقائق.",
  "6-digit code": "رمز من 6 أرقام",
  "Use another email": "استخدام بريد إلكتروني آخر",
  "Send a new code": "إرسال رمز جديد",
  "We send you a code by email, no password needed.": "نرسل إليك رمزًا عبر البريد الإلكتروني، بلا حاجة إلى كلمة مرور.",
  "Use a password instead": "استخدام كلمة مرور بدلًا من ذلك",
  "Email me a code instead": "إرسال رمز إلى بريدي الإلكتروني بدلًا من ذلك",
  "This account is not allowed to open this admin panel. Ask an admin to add your email address.":
    "هذا الحساب غير مصرَّح له بفتح لوحة الإدارة هذه. يُرجى طلب إضافة عنوان بريدك الإلكتروني من أحد المشرفين.",
  "Your identity provider has not verified your email address.":
    "لم يتحقق مزوّد الهوية لديك من عنوان بريدك الإلكتروني.",
  "Your identity provider did not share an email address.":
    "لم يشارك مزوّد الهوية لديك عنوان بريد إلكتروني.",
  "Sign in with an account of your organization.": "يُرجى تسجيل الدخول بحساب تابع لمؤسستك.",
  "This sign-in has expired. Try again.": "انتهت صلاحية تسجيل الدخول هذا. يُرجى إعادة المحاولة.",
  "The answer of your identity provider could not be verified. Try again.":
    "تعذّر التحقق من رد مزوّد الهوية لديك. يُرجى إعادة المحاولة.",
  "The sign-in was cancelled.": "أُلغي تسجيل الدخول.",
  "Your identity provider could not be reached. Try again in a moment.":
    "تعذّر الوصول إلى مزوّد الهوية لديك. يُرجى إعادة المحاولة بعد قليل.",
  "This account needs a Pro license on this admin panel. Ask an admin.":
    "يتطلب هذا الحساب ترخيص Pro في لوحة الإدارة هذه. يُرجى مراجعة أحد المشرفين.",
  "This way of signing in is not available.": "طريقة تسجيل الدخول هذه غير متاحة.",
  "Single sign-on is not set up correctly on the server.":
    "تسجيل الدخول الموحَّد (SSO) غير مضبوط بشكل صحيح على الخادم.",

  // Shared components (src/feedback, src/layout, src/ui)
  Breadcrumb: "مسار التنقل",
  Dismiss: "إغلاق",
  "Select...": "اختيار...",
  "No options": "لا توجد خيارات",
  "Loading...": "جارٍ التحميل...",
  "Create \"{value}\"": "إنشاء «{value}»",

  // Helpers (src/helpers)
  "Copied to the clipboard": "تم النسخ إلى الحافظة",
  "The text could not be copied": "تعذّر نسخ النص",
  "Please confirm": "يُرجى التأكيد",
  "Are you sure?": "تأكيد هذا الإجراء؟",
  Confirm: "تأكيد",
  "Your request has been successfully processed": "تمت معالجة طلبك بنجاح",
  "You are not authorized to execute this action": "ليست لديك صلاحية تنفيذ هذا الإجراء",
};
