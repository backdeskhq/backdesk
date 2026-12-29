// Messages of the server (packages/backdesk/src), shown as they come: utils.getErrorMessage translates
// the ones written here, the others stay in English (a message that names a field or a status, an
// error of the database). Only what a user of the panel can meet is here, not the answers meant for
// a developer or an agent.
export default {
  "Invalid request": "غلط درخواست",
  "Not authorized": "آپ کو اس ایکشن کی اجازت نہیں",
  "Not authenticated": "آپ اب سائن ان نہیں ہیں",
  "Not found": "نہیں ملا",
  "Item not found": "آئٹم نہیں ملا",
  "Request not found": "درخواست نہیں ملی",
  "This request has already been decided": "اس درخواست پر پہلے ہی فیصلہ ہو چکا ہے",
  "No item selected": "کوئی آئٹم منتخب نہیں",
  "An error occured": "ایک خرابی پیش آئی",
  "Request too large": "درخواست بہت بڑی ہے",
  "Your IP address is not allowed": "آپ کے IP ایڈریس کو اجازت نہیں",

  // Sign-in and confirmation
  "Email and password are required": "ای میل ایڈریس اور پاس ورڈ لازمی ہیں",
  "An email is required": "ای میل ایڈریس لازمی ہے",
  "Wrong email or password": "ای میل ایڈریس یا پاس ورڈ غلط ہے",
  "Wrong or expired code": "کوڈ غلط ہے یا اس کی میعاد ختم ہو چکی ہے",
  "Wrong password or code": "پاس ورڈ یا کوڈ غلط ہے",
  "Too many attempts, please retry in 15 minutes": "بہت زیادہ کوششیں، براہ کرم 15 منٹ بعد دوبارہ کوشش کریں",
  "Your account has no password nor sign-in code to confirm who you are":
    "آپ کی شناخت کی تصدیق کے لیے آپ کے اکاؤنٹ میں نہ پاس ورڈ ہے نہ سائن ان کوڈ",
  "This field cannot be revealed": "یہ فیلڈ دکھایا نہیں جا سکتا",

  // Records
  "An error occured when saving the item": "آئٹم محفوظ کرتے وقت ایک خرابی پیش آئی",
  "Unable to update the model": "آئٹم اپ ڈیٹ نہیں ہو سکا",
  "An error occured when deleting the items": "آئٹمز حذف کرتے وقت ایک خرابی پیش آئی",
  "Unable to delete the model items": "آئٹمز حذف نہیں ہو سکے",
  "Invalid filters": "غلط فلٹرز",
  "Too many filters": "بہت زیادہ فلٹرز",
  "Too many levels of filters": "فلٹرز کی بہت زیادہ سطحیں",
  "Invalid segment": "غلط سیگمنٹ",
  "Invalid action": "غلط ایکشن",
  "Invalid model": "غلط ماڈل",

  // Dashboards
  "Unknown chart": "نامعلوم چارٹ",
  "The query of this chart failed (see the logs of the server)":
    "اس چارٹ کی کوئری ناکام ہو گئی (سرور کے لاگز دیکھیں)",

  // Collaboration
  "Unable to save the activity": "سرگرمی محفوظ نہیں ہو سکی",
  "You can only delete your own conversations": "آپ صرف اپنی گفتگوئیں حذف کر سکتے ہیں",
  "You can only delete your own comments": "آپ صرف اپنے تبصرے حذف کر سکتے ہیں",

  // Account, settings and agents
  "Unknown language": "نامعلوم زبان",
  "The image must be a data:image/… URL or an https:// URL, 100 KB at most":
    "تصویر data:image/… URL یا https:// URL ہونی چاہیے، زیادہ سے زیادہ 100 KB",
  "This license key is not valid": "یہ لائسنس کلید درست نہیں",
  "The agent needs a name": "ایجنٹ کا نام ضروری ہے",
  "Agent key not found": "ایجنٹ کلید نہیں ملی",
  "Invalid expiration": "میعاد غلط ہے",
  "Choose at least one model (or \"*\")": "کم از کم ایک ماڈل منتخب کریں (یا \"*\")",
  "Free queries need a key with access to every model":
    "آزاد کوئریز کے لیے ایسی کلید چاہیے جسے ہر ماڈل تک رسائی ہو",
  "Unable to list agent requests": "ایجنٹس کی درخواستوں کی فہرست نہیں بن سکی",
  "Unable to list agent logs": "ایجنٹس کے لاگز کی فہرست نہیں بن سکی",
};
