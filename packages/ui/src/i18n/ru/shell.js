// Shell of the app, sign-in pages, shared components and helpers
// (src/App.jsx, src/shell, src/auth, src/feedback, src/layout, src/ui, src/helpers)
export default {
  // Screens shown instead of the app (src/App.jsx, src/shell/AppShell.jsx)
  "Add your first user": "Добавьте первого пользователя",
  "{name} is mounted, but nobody can sign in yet. Declare who has access in the options, then restart your server:":
    "Панель {name} подключена, но войти пока никто не может. Укажите в параметрах, у кого есть доступ, затем перезапустите сервер:",
  "You can also plug your own login with the {auth} option.":
    "Вы также можете подключить собственный вход с помощью параметра {auth}.",
  "Sign in to your application first": "Сначала войдите в своё приложение",
  "Sign in": "Войти",
  "{name} uses the session of your application. Sign in there with an account allowed to open this admin panel.":
    "{name} использует сеанс вашего приложения. Войдите в него с аккаунтом, которому разрешено открывать эту панель администрирования.",
  "{name} uses the session of your application. Sign in there with an account allowed to open this admin panel, then reload this page.":
    "{name} использует сеанс вашего приложения. Войдите в него с аккаунтом, которому разрешено открывать эту панель администрирования, затем перезагрузите эту страницу.",
  "A Pro license is needed": "Требуется лицензия Pro",
  "Your account has a custom role, and custom roles need a Pro license. Ask an admin of {name} to add a license key.":
    "У вашего аккаунта настраиваемая роль, а для настраиваемых ролей требуется лицензия Pro. Попросите администратора панели {name} добавить лицензионный ключ.",
  "This admin panel is restricted to some IP addresses ({authorizedIps} option), which needs a Pro license. Until one is set, nobody can come in.":
    "Доступ к этой панели администрирования ограничен определёнными IP-адресами (параметр {authorizedIps}), для чего требуется лицензия Pro. Пока она не задана, войти не может никто.",
  "Set the key with the {license} option of the server or the {variable} environment variable, or remove {authorizedIps}.":
    "Задайте ключ в параметре {license} сервера или в переменной окружения {variable} либо удалите {authorizedIps}.",
  "The admin panel could not be loaded": "Не удалось загрузить панель администрирования",
  "Close menu": "Закрыть меню",
  "Open menu": "Открыть меню",
  "Nothing to show yet": "Пока нечего показывать",
  "Your role does not give access to any section of this admin panel. Ask an admin to change it.":
    "Ваша роль не даёт доступа ни к одному разделу этой панели администрирования. Попросите администратора изменить её.",
  "Unable to reach the server": "Не удалось связаться с сервером",

  // Sidebar (src/shell/Sidebar.jsx)
  Updates: "Новое",
  "All activities": "Вся активность",
  "Data operations": "Операции с данными",
  Discussions: "Обсуждения",
  Mentions: "Упоминания",
  "Log out": "Выйти",
  "Pro license of {email}": "Лицензия Pro: {email}",
  "Licensed to {email}": "Лицензия выдана: {email}",
  "Back to app": "Вернуться в приложение",
  "My account": "Мой аккаунт",
  Main: "Основная навигация",
  "Search or jump to…": "Поиск и переход…",

  // Command palette (src/shell/CommandPalette.jsx, src/ui/command.jsx)
  "Command palette": "Палитра команд",
  "Search or type a command…": "Найдите что-нибудь или введите команду…",
  "No results for “{query}”": "По запросу «{query}» ничего не найдено",
  "Search in": "Искать в",
  "Search “{query}” in {name}": "Искать «{query}» в модели «{name}»",
  "Settings › {page}": "Настройки › {page}",
  "See the users": "Посмотреть пользователей",
  "Use the system theme": "Использовать системную тему",
  "Switch to the dark theme": "Включить тёмную тему",
  "Switch to the light theme": "Включить светлую тему",
  navigate: "перемещение",
  open: "открыть",

  // Theme (src/ui/theme.jsx)
  Theme: "Тема",
  System: "Системная",
  Light: "Светлая",
  Dark: "Тёмная",

  // Sign-in (src/auth)
  "Powered by {name}": "Работает на {name}",
  Login: "Вход",
  "Log in to {name}": "Вход: {name}",
  "you@company.com": "you@company.com",
  "Log in": "Войти",
  "Continue with {name}": "Продолжить через {name}",
  "Enter your code": "Введите код",
  "If {email} can sign in with a code, we just sent it. It is valid for 10 minutes.":
    "Если для адреса {email} доступен вход по коду, мы только что отправили его. Код действителен 10 минут.",
  "6-digit code": "Код из 6 цифр",
  "Use another email": "Использовать другой адрес",
  "Send a new code": "Отправить новый код",
  "We send you a code by email, no password needed.": "Мы отправим вам код по почте, пароль не нужен.",
  "Use a password instead": "Войти по паролю",
  "Email me a code instead": "Получить код по почте",
  "This account is not allowed to open this admin panel. Ask an admin to add your email address.":
    "Этому аккаунту не разрешено открывать эту панель администрирования. Попросите администратора добавить ваш адрес электронной почты.",
  "Your identity provider has not verified your email address.":
    "Ваш поставщик удостоверений не подтвердил ваш адрес электронной почты.",
  "Your identity provider did not share an email address.":
    "Ваш поставщик удостоверений не передал адрес электронной почты.",
  "Sign in with an account of your organization.": "Войдите с аккаунтом вашей организации.",
  "This sign-in has expired. Try again.": "Время этого входа истекло. Повторите попытку.",
  "The answer of your identity provider could not be verified. Try again.":
    "Не удалось проверить ответ вашего поставщика удостоверений. Повторите попытку.",
  "The sign-in was cancelled.": "Вход отменён.",
  "Your identity provider could not be reached. Try again in a moment.":
    "Не удалось связаться с вашим поставщиком удостоверений. Повторите попытку чуть позже.",
  "This account needs a Pro license on this admin panel. Ask an admin.":
    "Для этого аккаунта в этой панели администрирования требуется лицензия Pro. Обратитесь к администратору.",
  "This way of signing in is not available.": "Этот способ входа недоступен.",
  "Single sign-on is not set up correctly on the server.":
    "Единый вход (SSO) настроен на сервере неправильно.",

  // Shared components (src/feedback, src/layout, src/ui)
  Breadcrumb: "Навигационная цепочка",
  Dismiss: "Закрыть",
  "Select...": "Выберите...",
  "No options": "Нет вариантов",
  "Loading...": "Загрузка...",
  "Create \"{value}\"": "Создать «{value}»",

  // Helpers (src/helpers)
  "Copied to the clipboard": "Скопировано в буфер обмена",
  "The text could not be copied": "Не удалось скопировать текст",
  "Please confirm": "Подтверждение",
  "Are you sure?": "Вы уверены?",
  Confirm: "Подтвердить",
  "Your request has been successfully processed": "Ваш запрос выполнен",
  "You are not authorized to execute this action": "У вас нет прав на выполнение этого действия",
};
