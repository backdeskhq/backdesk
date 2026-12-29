// Languages of the interface. The UI holds the translations (packages/ui/src/i18n); the server only
// knows which languages exist, stores the one each user chose, and writes its emails in it.
//
// The language of a user is the one of their account, else the `locale` option, else the language of
// their browser (decided by the UI), else English.
// The ten most spoken languages, in the order of the selector of the UI
const LOCALES = ['en', 'zh', 'hi', 'es', 'fr', 'ar', 'bn', 'pt', 'ru', 'ur'];

const isLocale = value => typeof value === 'string' && LOCALES.includes(value);

const MAILS = {
  en: {
    login_code_subject: '{code} is your {app} sign-in code',
    login_code_intro: 'Your sign-in code for {app}:',
    login_code_outro: 'It is valid for 10 minutes. If you did not ask for it, you can ignore this email.'
  },
  fr: {
    login_code_subject: '{code} est votre code de connexion à {app}',
    login_code_intro: 'Votre code de connexion à {app} :',
    login_code_outro: 'Il est valable 10 minutes. Si vous ne l\'avez pas demandé, vous pouvez ignorer cet email.'
  },
  zh: {
    login_code_subject: '{code} 是您的 {app} 登录验证码',
    login_code_intro: '您的 {app} 登录验证码：',
    login_code_outro: '验证码 10 分钟内有效。如果这不是您本人的操作，请忽略此邮件。'
  },
  hi: {
    login_code_subject: '{code} आपका {app} साइन-इन कोड है',
    login_code_intro: '{app} के लिए आपका साइन-इन कोड:',
    login_code_outro: 'यह 10 मिनट तक मान्य है। अगर आपने इसका अनुरोध नहीं किया है, तो इस ईमेल को अनदेखा करें।'
  },
  es: {
    login_code_subject: '{code} es tu código de acceso a {app}',
    login_code_intro: 'Tu código de acceso a {app}:',
    login_code_outro: 'Es válido durante 10 minutos. Si no lo has solicitado, puedes ignorar este correo.'
  },
  ar: {
    login_code_subject: '{code} هو رمز تسجيل الدخول إلى {app}',
    login_code_intro: 'رمز تسجيل الدخول إلى {app}:',
    login_code_outro: 'الرمز صالح لمدة 10 دقائق. إذا لم تطلبه، يمكنك تجاهل هذه الرسالة.'
  },
  bn: {
    login_code_subject: '{code} আপনার {app} সাইন-ইন কোড',
    login_code_intro: '{app}-এর জন্য আপনার সাইন-ইন কোড:',
    login_code_outro: 'এটি 10 মিনিটের জন্য বৈধ। আপনি এটি না চেয়ে থাকলে এই ইমেলটি উপেক্ষা করতে পারেন।'
  },
  pt: {
    login_code_subject: '{code} é o seu código de acesso ao {app}',
    login_code_intro: 'Seu código de acesso ao {app}:',
    login_code_outro: 'Ele é válido por 10 minutos. Se você não o solicitou, pode ignorar este e-mail.'
  },
  ru: {
    login_code_subject: '{code} — ваш код для входа в {app}',
    login_code_intro: 'Ваш код для входа в {app}:',
    login_code_outro: 'Код действителен 10 минут. Если вы его не запрашивали, просто проигнорируйте это письмо.'
  },
  ur: {
    login_code_subject: '{code} آپ کا {app} سائن اِن کوڈ ہے',
    login_code_intro: '{app} کے لیے آپ کا سائن اِن کوڈ:',
    login_code_outro: 'یہ 10 منٹ کے لیے کارآمد ہے۔ اگر آپ نے اس کی درخواست نہیں کی تو اس ای میل کو نظر انداز کر دیں۔'
  }
};

// Text of an email in a language (English when the language is unknown)
const mailText = (locale, key, values = {}) => {
  const texts = MAILS[isLocale(locale) ? locale : 'en'];
  return texts[key].replace(/\{(\w+)\}/g, (match, name) => {
    return Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : match;
  });
};

module.exports = {
  LOCALES,
  isLocale,
  mailText
};
