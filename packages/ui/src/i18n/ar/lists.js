// Lists of records, display of the values and filters (src/data, src/filters, src/modals/FiltersModal.jsx)
export default {
  // Table
  "No match for your search": "لا نتائج لبحثك",
  "Nothing found for “{search}”": "لا نتائج عن «{search}»",
  "Reset filters": "إعادة ضبط عوامل التصفية",
  "No results match your filters": "لا نتائج تطابق عوامل التصفية",
  "Try to change or remove some filters.": "يمكنك تجربة تعديل بعض عوامل التصفية أو إزالتها.",
  "No data yet": "لا توجد بيانات بعد",
  "This model does not have any item yet.": "لا يحتوي هذا النموذج على أي عنصر بعد.",
  "Select all": "تحديد الكل",
  "Select row": "تحديد الصف",

  // Values
  "Open {name}": "فتح: {name}",
  "Open item": "فتح العنصر",
  yes: "نعم",
  no: "لا",
  "[…] {count} item": {
    zero: "[…] لا عناصر",
    one: "[…] عنصر واحد",
    two: "[…] عنصران",
    few: "[…] {count} عناصر",
    many: "[…] {count} عنصرًا",
    other: "[…] {count} عنصر",
  },
  "{…} {count} key": {
    zero: "{…} لا مفاتيح",
    one: "{…} مفتاح واحد",
    two: "{…} مفتاحان",
    few: "{…} {count} مفاتيح",
    many: "{…} {count} مفتاحًا",
    other: "{…} {count} مفتاح",
  },

  // Pagination
  "{from}–{to} of {total} {name}": "{from}–{to} من {total} ({name})",
  Rows: "الصفوف",
  "Page {page} of {count}": "الصفحة {page} من {count}",
  "Previous page": "الصفحة السابقة",
  "Next page": "الصفحة التالية",

  // Toolbar and selection
  "Clear the search": "مسح البحث",
  Filter: "تصفية",
  "Selected items": "العناصر المحدَّدة",
  "{count} {name} selected": "المحدَّد: {count} ({name})",
  "Loading the actions": "جارٍ تحميل الإجراءات",
  "Export CSV": "تصدير CSV",
  "Clear the selection": "إلغاء التحديد",

  // Pages
  "No model is declared yet, or your role does not give access to any of them. Check the models passed to the package, or ask an admin to give your role access.":
    "لم يُعرَّف أي نموذج بعد، أو أن دورك لا يتيح الوصول إلى أي نموذج. يُرجى التحقق من النماذج الممرَّرة إلى الحزمة، أو طلب منح دورك حق الوصول من أحد المشرفين.",

  // Filters
  Filters: "عوامل التصفية",
  "Only show the {name} that match these conditions.": "عرض ما يطابق هذه الشروط فقط ({name}).",
  "Clear all": "مسح الكل",
  "{count} filter without a value won’t be applied": {
    zero: "لا توجد عوامل تصفية بلا قيمة",
    one: "لن يُطبَّق عامل تصفية واحد لأنه بلا قيمة",
    two: "لن يُطبَّق عاملا تصفية لأنهما بلا قيمة",
    few: "لن تُطبَّق {count} عوامل تصفية لأنها بلا قيمة",
    many: "لن يُطبَّق {count} عامل تصفية لأنها بلا قيمة",
    other: "لن يُطبَّق {count} عامل تصفية لأنها بلا قيمة",
  },
  "Apply {count} filter": {
    zero: "تطبيق",
    one: "تطبيق عامل تصفية واحد",
    two: "تطبيق عاملَي تصفية",
    few: "تطبيق {count} عوامل تصفية",
    many: "تطبيق {count} عامل تصفية",
    other: "تطبيق {count} عامل تصفية",
  },
  Where: "حيث",
  "Combine the filters with": "طريقة دمج عوامل التصفية",
  and: "و",
  "Remove the group": "إزالة المجموعة",
  "Remove the filter": "إزالة عامل التصفية",
  "Add filter": "إضافة عامل تصفية",
  "Add group": "إضافة مجموعة",
  "Select a field": "اختيار حقل",
  Operator: "المعامل",
  "Select a value": "اختيار قيمة",
  "Enter a value": "إدخال قيمة",
  "Enter a number": "إدخال رقم",

  // Operators of a filter
  is: "يساوي",
  "is not": "لا يساوي",
  "is present": "له قيمة",
  "is blank": "فارغ",
  "starts with": "يبدأ بـ",
  "ends with": "ينتهي بـ",
  contains: "يحتوي على",
  "not contains": "لا يحتوي على",
  "is true": "صحيح",
  "is false": "خاطئ",
  "is greater than": "أكبر من",
  "is less than": "أصغر من",
  "is before": "قبل",
  "is after": "بعد",
  "is today": "اليوم",
  "was yesterday": "أمس",
  "was in previous week": "في الأسبوع الماضي",
  "was in previous month": "في الشهر الماضي",
  "was in previous year": "في السنة الماضية",
  // Filter on several values, export of a whole list
  "is one of": "أحد القيم التالية",
  "{count} item has been exported": {"zero": "لم يُصدَّر أي عنصر", "one": "تم تصدير عنصر واحد", "two": "تم تصدير عنصرين", "few": "تم تصدير {count} عناصر", "many": "تم تصدير {count} عنصرًا", "other": "تم تصدير {count} عنصر"},
  "Only the first {count} items have been exported": "تم تصدير أول {count} عنصر فقط",
};
