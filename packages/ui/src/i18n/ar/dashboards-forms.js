// Dashboards and charts, form inputs, modals (src/dashboard, src/forms, src/modals)
export default {
  // Dashboards
  "{app} › Dashboard": "{app} › لوحة المعلومات",
  "No dashboard yet": "لا توجد لوحات معلومات بعد",
  "Dashboards are declared in the code of your server, in the “dashboards” option: charts and lists on your models, the same in every environment.":
    "تُعرَّف لوحات المعلومات في شيفرة خادمك، في الخيار «dashboards»: مخططات وقوائم مبنية على نماذجك، متطابقة في جميع البيئات.",
  "No dashboard has been declared for this admin panel yet.":
    "لم تُعرَّف أي لوحة معلومات للوحة الإدارة هذه بعد.",
  "View all": "عرض الكل",
  "No overview page": "لا توجد نظرة عامة",
  "This dashboard is empty": "لوحة المعلومات هذه فارغة",
  "The overview of a model (key fields, charts and lists) is declared in the code of your server, in the “modelSettings” option.":
    "تُعرَّف النظرة العامة لأي نموذج (الحقول الرئيسية والمخططات والقوائم) في شيفرة خادمك، في الخيار «modelSettings».",
  "The charts and lists of a dashboard are declared in the code of your server, in the “dashboards” option.":
    "تُعرَّف مخططات لوحة المعلومات وقوائمها في شيفرة خادمك، في الخيار «dashboards».",

  // Charts
  Day: "يوم",
  Week: "أسبوع",
  Month: "شهر",
  Year: "سنة",
  Timeframe: "الفترة",
  Live: "مباشر",
  "Updated every {count} second": {
    zero: "يُحدَّث كل {count} ثانية",
    one: "يُحدَّث كل ثانية",
    two: "يُحدَّث كل ثانيتين",
    few: "يُحدَّث كل {count} ثوانٍ",
    many: "يُحدَّث كل {count} ثانية",
    other: "يُحدَّث كل {count} ثانية",
  },
  "{percent}% of the objective": "{percent}% من الهدف",
  "No data to show": "لا توجد بيانات للعرض",
  "Invalid response": "استجابة غير صالحة",
  "Invalid data format": "تنسيق بيانات غير صالح",
  "Unable to load this chart": "تعذّر تحميل هذا المخطط",
  error: "خطأ",

  // Form inputs
  Copy: "نسخ",
  "Copy {label}": "نسخ: {label}",
  "Copy the value": "نسخ القيمة",
  "Pick a date and time": "اختيار تاريخ ووقت",
  "Pick a date": "اختيار تاريخ",
  Time: "الوقت",
  Now: "الآن",
  Clear: "مسح",
  "Clear the date": "مسح التاريخ",
  "Unmanaged field: {field}": "حقل غير مدعوم: {field}",
  "Unmanaged field: {field} ({type})": "حقل غير مدعوم: {field} ({type})",
  "Select a value…": "اختيار قيمة…",
  "Select one or several values…": "اختيار قيمة واحدة أو أكثر…",
  "Type a value and press Enter…": "كتابة قيمة ثم الضغط على Enter…",
  "Type a value and press Enter": "كتابة قيمة ثم الضغط على Enter",
  "Add “{value}”": "إضافة «{value}»",
  "Upload an image": "رفع صورة",
  "Change the image": "تغيير الصورة",
  Remove: "إزالة",
  "The image must be a PNG, JPEG, WebP or GIF file": "يجب أن تكون الصورة ملفًا بصيغة PNG أو JPEG أو WebP أو GIF",
  "The image could not be read, please try another one": "تعذّرت قراءة الصورة، يُرجى تجربة صورة أخرى",
  "Cropped to a square and resized to {size}×{size}. You can also drop it on the image.":
    "تُقص الصورة إلى مربع ويُغيَّر حجمها إلى {size}×{size}. يمكنك أيضًا إفلاتها على الصورة.",
  "Invalid JSON: the last valid value is kept": "JSON غير صالح: يُحتفظ بآخر قيمة صالحة",
  "Unknown referenced model": "النموذج المشار إليه غير معروف",
  "Type to search…": "الكتابة للبحث…",
  "Type to search": "الكتابة للبحث",
  "No match": "لا نتائج",

  // Modals
  "Select…": "اختيار…",
  "Required fields to continue": "الحقول المطلوبة للمتابعة",
  Submit: "إرسال",
  "The {name} has been created": "تم الإنشاء: {name}",
  "Only show the required fields": "عرض الحقول المطلوبة فقط",
  "Access not allowed from here": "الوصول غير مسموح من هذا المكان",
  "You are not allowed to access this admin panel from your current place. Ask the technical manager of your team.":
    "غير مسموح لك بالوصول إلى لوحة الإدارة هذه من مكانك الحالي. يُرجى مراجعة المسؤول التقني في فريقك.",
  "The server could not be reached": "تعذّر الوصول إلى الخادم",
  "The server returned an error": "أعاد الخادم خطأ",
  "Reveal {field}": "إظهار القيمة: {field}",
  "The value is shown to you only, and this is written in the audit trail.":
    "تُعرض القيمة لك وحدك، ويُسجَّل ذلك في سجل التدقيق.",
  "To confirm it is you, we send a code to {email}.":
    "للتأكد من هويتك، نرسل رمزًا إلى {email}.",
  "Code received by email": "الرمز المستلَم عبر البريد الإلكتروني",
  "Your password": "كلمة مرورك",
  // Range of dates
  "Add a time": "إضافة وقت",
};
