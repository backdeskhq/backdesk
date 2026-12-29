// Messages of the server (packages/backdesk/src), shown as they come: utils.getErrorMessage translates
// the ones written here, the others stay in English (a message that names a field or a status, an
// error of the database). Only what a user of the panel can meet is here, not the answers meant for
// a developer or an agent.
export default {
  "Invalid request": "طلب غير صالح",
  "Not authorized": "ليست لديك صلاحية لهذا الإجراء",
  "Not authenticated": "لم يعد تسجيل دخولك ساريًا",
  "Not found": "غير موجود",
  "Item not found": "العنصر غير موجود",
  "Request not found": "الطلب غير موجود",
  "This request has already been decided": "تم البتّ في هذا الطلب مسبقًا",
  "No item selected": "لم يُحدَّد أي عنصر",
  "An error occured": "حدث خطأ",
  "Request too large": "حجم الطلب كبير جدًا",
  "Your IP address is not allowed": "عنوان IP الخاص بك غير مسموح به",

  // Sign-in and confirmation
  "Email and password are required": "البريد الإلكتروني وكلمة المرور مطلوبان",
  "An email is required": "البريد الإلكتروني مطلوب",
  "Wrong email or password": "البريد الإلكتروني أو كلمة المرور غير صحيحة",
  "Wrong or expired code": "الرمز غير صحيح أو منتهي الصلاحية",
  "Wrong password or code": "كلمة المرور أو الرمز غير صحيح",
  "Too many attempts, please retry in 15 minutes": "محاولات كثيرة جدًا، يُرجى إعادة المحاولة بعد 15 دقيقة",
  "Your account has no password nor sign-in code to confirm who you are":
    "ليس لحسابك كلمة مرور ولا رمز تسجيل دخول لتأكيد هويتك",
  "This field cannot be revealed": "لا يمكن إظهار هذا الحقل",

  // Records
  "An error occured when saving the item": "حدث خطأ أثناء حفظ العنصر",
  "Unable to update the model": "تعذّر تعديل العنصر",
  "An error occured when deleting the items": "حدث خطأ أثناء حذف العناصر",
  "Unable to delete the model items": "تعذّر حذف العناصر",
  "Invalid filters": "عوامل تصفية غير صالحة",
  "Too many filters": "عوامل تصفية كثيرة جدًا",
  "Too many levels of filters": "مستويات كثيرة جدًا من عوامل التصفية",
  "Invalid segment": "شريحة غير صالحة",
  "Invalid action": "إجراء غير صالح",
  "Invalid model": "نموذج غير صالح",

  // Dashboards
  "Unknown chart": "مخطط غير معروف",
  "The query of this chart failed (see the logs of the server)":
    "فشل استعلام هذا المخطط (التفاصيل في سجلات الخادم)",

  // Collaboration
  "Unable to save the activity": "تعذّر حفظ النشاط",
  "You can only delete your own conversations": "لا يمكنك حذف سوى محادثاتك",
  "You can only delete your own comments": "لا يمكنك حذف سوى تعليقاتك",

  // Account, settings and agents
  "Unknown language": "لغة غير معروفة",
  "The image must be a data:image/… URL or an https:// URL, 100 KB at most":
    "يجب أن تكون الصورة رابط data:image/… أو رابط https://، وبحجم لا يتجاوز 100 كيلوبايت",
  "This license key is not valid": "مفتاح الترخيص هذا غير صالح",
  "The agent needs a name": "يجب أن يكون للوكيل اسم",
  "Agent key not found": "مفتاح الوكيل غير موجود",
  "Invalid expiration": "انتهاء صلاحية غير صالح",
  "Choose at least one model (or \"*\")": "يُرجى اختيار نموذج واحد على الأقل (أو \"*\")",
  "Free queries need a key with access to every model":
    "تتطلب الاستعلامات الحرة مفتاحًا له حق الوصول إلى جميع النماذج",
  "Unable to list agent requests": "تعذّر عرض طلبات الوكلاء",
  "Unable to list agent logs": "تعذّر عرض سجلات الوكلاء",
};
