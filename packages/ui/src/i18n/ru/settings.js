// Settings and license screens (src/settings, src/license)
export default {
  // Layout and routes

  // General
  "Name and logo of this admin panel, visible by all its users. They are the {name} and {logo} options of your server: change them in your code and deploy, they are the same in every environment.":
    "Название и логотип этой панели администрирования, которые видят все её пользователи. Это параметры {name} и {logo} вашего сервера: измените их в коде и разверните его, они одинаковы во всех окружениях.",
  Name: "Название",
  "Shown in the sidebar, the login page and the browser tab.":
    "Показывается в боковой панели, на странице входа и во вкладке браузера.",
  Logo: "Логотип",
  "Shown next to the name.": "Показывается рядом с названием.",
  "No logo: the first letter of the name is shown.": "Логотипа нет: показывается первая буква названия.",
  Installation: "Установка",
  "Everything is stored in your own database. Nothing leaves your server.":
    "Всё хранится в вашей собственной базе данных. Ничто не покидает ваш сервер.",
  Database: "База данных",
  Package: "Пакет",

  // Users
  "People who can open {app}. The list is the {option} option of your server: change it in your code and deploy, it is the same in every environment.":
    "Люди, которые могут открывать панель «{app}». Этот список — параметр {option} вашего сервера: измените его в коде и разверните его, он одинаков во всех окружениях.",
  "People who can open {app}. They sign in through your application, which also gives them their role. They appear here the first time they come.":
    "Люди, которые могут открывать панель «{app}». Они входят через ваше приложение, которое также назначает им роль. Они появляются здесь после первого посещения.",
  Role: "Роль",
  "Sign-in": "Вход",
  Status: "Статус",
  "Cannot sign in": "Не может войти",
  Active: "Активен",
  "Email code": "Код по почте",
  You: "Вы",

  // Roles
  "A custom role defines what its users can see and do: sections, models and operations. Roles are the {option} option of your server, the same in every environment. Admins always have full access.":
    "Настраиваемая роль определяет, что её пользователи могут видеть и делать: разделы, модели и операции. Роли — это параметр {option} вашего сервера, одинаковый во всех окружениях. У администраторов всегда полный доступ.",
  "Without a custom role, a member sees all the data and dashboards, and has no access to the settings.":
    "Без настраиваемой роли участник видит все данные и дашборды и не имеет доступа к настройкам.",
  "The users of the roles below cannot sign in without the license.":
    "Пользователи с ролями, указанными ниже, не могут войти без лицензии.",
  "No custom role yet": "Настраиваемых ролей пока нет",
  "Members see all the data and dashboards. Declare a role in the “roles” option of your server to limit what some users can see and do, then give it to them in “users”.":
    "Участники видят все данные и дашборды. Объявите роль в параметре «roles» вашего сервера, чтобы ограничить то, что могут видеть и делать некоторые пользователи, затем назначьте её им в «users».",
  "No section": "Нет разделов",
  "Dashboards: all": "Дашборды: все",
  "Dashboards: none": "Дашборды: нет",
  "Dashboards: none, except {list}": "Дашборды: только {list}",
  "Dashboards: all, without {list}": "Дашборды: все, кроме {list}",
  "This role gives access to no model.": "Эта роль не даёт доступа ни к одной модели.",
  Model: "Модель",
  Update: "Изменить",
  Segments: "Сегменты",

  // Scope of an operation
  "Operation settings": "Настройки операции",
  Scope: "Область действия",
  "Only some of them": "Только некоторые",
  "Nothing to select on this model.": "В этой модели нечего выбирать.",

  // AI agents
  "Let your AI agents work in this admin panel, under your control.":
    "Позвольте вашим ИИ-агентам работать в этой панели администрирования под вашим контролем.",
  "An MCP server mounted next to this admin panel: nothing to host, no data sent to a third party.":
    "MCP-сервер, подключённый рядом с этой панелью администрирования: ничего не нужно размещать, данные не передаются третьим лицам.",
  "Agent keys limited to some models, read only or not, revocable at once.":
    "Ключи агентов, ограниченные определёнными моделями, только для чтения или нет, с мгновенным отзывом.",
  "Actions asked by an agent wait for the approval of a human.":
    "Действия, запрошенные агентом, ждут одобрения человека.",
  "A log of every call made by an agent.": "Журнал всех вызовов, сделанных агентами.",
  "Agents connect to the MCP server of this admin panel with a key. They see what their key allows, and a human approves the actions they ask to run.":
    "Агенты подключаются к MCP-серверу этой панели администрирования с помощью ключа. Они видят то, что разрешает их ключ, а действия, которые они просят выполнить, одобряет человек.",
  Refresh: "Обновить",
  "New agent key": "Новый ключ агента",
  "The MCP server is not available on this installation.": "В этой установке MCP-сервер недоступен.",
  "MCP endpoint": "Адрес MCP-сервера",
  "the MCP endpoint": "адрес MCP-сервера",
  Section: "Раздел",
  "Agent keys": "Ключи агентов",
  "Pending approvals": "Ожидают одобрения",
  "dddd, MMMM Do YYYY, HH:mm:ss": "dddd, D MMMM YYYY [г.], HH:mm:ss",

  "No agent key yet": "Ключей агентов пока нет",
  "Create a key to connect an AI agent (Claude, Cursor, your own agent…) to this admin panel through its MCP server.":
    "Создайте ключ, чтобы подключить ИИ-агента (Claude, Cursor, вашего собственного агента…) к этой панели администрирования через её MCP-сервер.",
  Access: "Доступ",
  "Last used": "Последнее использование",
  Expires: "Истекает",
  "Created {when} by {name}": "Создан {when}, автор: {name}",
  "Created {when}": "Создан {when}",
  "All the models": "Все модели",
  "No model": "Нет моделей",
  "Read and propose actions": "Чтение и предложение действий",
  "Read only": "Только чтение",
  "Free queries": "Произвольные запросы",
  Never: "Никогда",
  Expired: "Истёк",
  "Actions for {name}": "Действия: {name}",
  Revoke: "Отозвать",
  "Revoke the agent key": "Отозвать ключ агента",
  "The agent using “{name}” loses its access at once. This cannot be undone.":
    "Агент, использующий ключ «{name}», сразу потеряет доступ. Это действие нельзя отменить.",
  "The agent key has been revoked": "Ключ агента отозван",

  "No pending request": "Нет запросов, ожидающих решения",
  "When an agent asks to run an action, it waits here until someone approves or rejects it.":
    "Когда агент просит выполнить действие, запрос ждёт здесь, пока кто-нибудь не одобрит или не отклонит его.",
  "Approvals are not available": "Одобрения недоступны",
  "This installation has no agent store: agents can read the data but cannot ask to run actions.":
    "В этой установке нет хранилища для агентов: агенты могут читать данные, но не могут просить о выполнении действий.",
  "{agent} wants to run {action}": "{agent} просит выполнить действие: {action}",
  "Unknown agent": "Неизвестный агент",
  "Waiting for approval": "Ожидает одобрения",
  "Your role does not allow you to run this action": "Ваша роль не позволяет вам выполнять это действие",
  Reject: "Отклонить",
  Approve: "Одобрить",
  "Reject the request": "Отклонить запрос",
  "“{action}” will not run. The agent is told so.": "Действие «{action}» не будет выполнено. Агент получит сообщение об этом.",
  "Reason (optional)": "Причина (необязательно)",
  "Approve this action?": "Одобрить это действие?",
  "“{action}” will run now on {count} item, on behalf of the agent “{agent}”.": {
    one: "Действие «{action}» будет выполнено сейчас для {count} записи от имени агента «{agent}».",
    few: "Действие «{action}» будет выполнено сейчас для {count} записей от имени агента «{agent}».",
    many: "Действие «{action}» будет выполнено сейчас для {count} записей от имени агента «{agent}».",
    other: "Действие «{action}» будет выполнено сейчас для {count} записи от имени агента «{agent}».",
  },
  unknown: "неизвестно",
  "Approve and run": "Одобрить и выполнить",
  "The action has been approved but failed: {error}": "Действие одобрено, но завершилось ошибкой: {error}",
  "unknown error": "неизвестная ошибка",
  "The action has been run": "Действие выполнено",
  "The request has been rejected": "Запрос отклонён",

  "No agent activity yet": "Активности агентов пока нет",
  "Every call of an agent is logged here.": "Здесь записывается каждый вызов агента.",
  When: "Когда",
  Agent: "Агент",
  Tool: "Инструмент",
  Result: "Результат",
  Duration: "Длительность",
  Success: "Успешно",

  // Agent key modals
  "A key lets one AI agent reach this admin panel through its MCP server. Create one key per agent, so each can be revoked on its own.":
    "Ключ даёт одному ИИ-агенту доступ к этой панели администрирования через её MCP-сервер. Создавайте отдельный ключ для каждого агента, чтобы каждый можно было отозвать независимо.",
  "Create the key": "Создать ключ",
  "Shown in the approvals and in the agent activity.": "Показывается в одобрениях и в активности агентов.",
  "ex: Support assistant": "например: Помощник поддержки",
  Models: "Модели",
  "The agent reads the data and can ask to run your actions: a human approves each action before it runs. It never edits a record itself.":
    "Агент читает данные и может просить о выполнении ваших действий: каждое действие перед выполнением одобряет человек. Сам агент никогда не изменяет записи.",
  "The agent can only read the data.": "Агент может только читать данные.",
  "The agent writes its own read-only queries (SQL, or an aggregation pipeline with MongoDB): joins and totals in one query. It can read every table and every column of your database, not only your models.":
    "Агент сам пишет запросы только для чтения (SQL или конвейер агрегации в MongoDB): соединения и итоги в одном запросе. Он может читать все таблицы и все столбцы вашей базы данных, а не только ваши модели.",
  "Allow free read-only queries": "Разрешить произвольные запросы только для чтения",
  Expiration: "Срок действия",
  "30 days": "30 дней",
  "90 days": "90 дней",
  "1 year": "1 год",
  "Add this to the MCP settings of your editor (ex: {path}).":
    "Добавьте это в настройки MCP вашего редактора (например: {path}).",
  "Run this command in your terminal.": "Выполните эту команду в терминале.",
  "Add this to {file} (it uses the {bridge} bridge).": "Добавьте это в {file} (используется мост {bridge}).",
  "Agent key created: {name}": "Ключ агента создан: {name}",
  "I have copied the token": "Токен скопирован",
  "This token is shown {once}: only its hash is stored. Copy it now and keep it in a safe place.":
    "Этот токен показывается {once}: хранится только его хеш. Скопируйте его сейчас и сохраните в надёжном месте.",
  "only once": "только один раз",
  "Agent token": "Токен агента",
  "the agent token": "токен агента",
  "Connect your agent": "Подключите агента",
  "MCP client": "MCP-клиент",
  "the configuration": "конфигурация",

  // License
  "{brand} is free for small teams. The Pro license is a one-time purchase, verified on your server: no account, no call to a license server.":
    "Для небольших команд {brand} предоставляется бесплатно. Лицензия Pro покупается один раз и проверяется на вашем сервере: без аккаунта и без обращений к серверу лицензий.",
  "Current plan": "Текущий тариф",
  Free: "Бесплатный",
  "The license key of this installation is not valid.": "Лицензионный ключ этой установки недействителен.",
  "Licensed to": "Лицензия выдана",
  Projects: "Проекты",
  Unlimited: "Без ограничений",
  Validity: "Срок действия",
  "Never expires, every version included": "Бессрочно, включая все версии",
  "Remove the key": "Удалить ключ",
  "Remove the license key": "Удалить лицензионный ключ",
  "This admin panel goes back to the free plan: AI agents stop working and the users with a custom role cannot sign in anymore. If your server restricts the admin to some IP addresses, nobody can come in until a key is set in its options. Nothing is deleted, and you can paste the key again at any time.":
    "Эта панель администрирования вернётся на бесплатный тариф: ИИ-агенты перестанут работать, а пользователи с настраиваемой ролью больше не смогут войти. Если ваш сервер ограничивает доступ к панели определёнными IP-адресами, никто не сможет войти, пока ключ не будет задан в его параметрах. Ничего не удаляется, и вы можете снова вставить ключ в любой момент.",
  "The license key has been removed": "Лицензионный ключ удалён",
  "Replace the key": "Заменить ключ",
  "License key": "Лицензионный ключ",
  "Paste the key you received by email. It can also be set in your code or with an environment variable.":
    "Вставьте ключ, полученный по почте. Его также можно задать в коде или в переменной окружения.",
  "What Pro unlocks": "Что открывает Pro",
  Feature: "Функция",
  Included: "Включено",
  "Not included": "Не включено",
  "Data: create, update, delete, filters, segments, actions, CSV export":
    "Данные: создание, изменение, удаление, фильтры, сегменты, действия, экспорт в CSV",
  "Dashboards and charts, model settings, collaboration":
    "Дашборды и графики, настройки моделей, совместная работа",
  "Unlimited users": "Неограниченное число пользователей",
  "Custom roles (per-model permissions)": "Настраиваемые роли (права по моделям)",
  "AI agents: MCP server, agent keys, human approvals, agent logs":
    "ИИ-агенты: MCP-сервер, ключи агентов, одобрение человеком, журналы агентов",
  "IP restriction: the admin only answers to the addresses you list":
    "Ограничение по IP: панель отвечает только адресам из вашего списка",
  "Single sign-on: Google, Microsoft, Okta, GitHub, OpenID Connect":
    "Единый вход: Google, Microsoft, Okta, GitHub, OpenID Connect",

  // License key form, upgrade notice and dialog
  "Buy a license": "Купить лицензию",
  "The license has been activated": "Лицензия активирована",
  Activate: "Активировать",
  "{feature} is a Pro feature": "{feature} — функция Pro",
  "This is a Pro feature": "Это функция Pro",
  "This needs a Pro license.": "Для этого требуется лицензия Pro.",
  "The license is a one-time purchase, verified offline.": "Лицензия покупается один раз и проверяется офлайн.",
  "Already have a key? Paste it here": "Уже есть ключ? Вставьте его сюда",
  "Ask an admin to activate a license in Settings › License.":
    "Попросите администратора активировать лицензию в разделе «Настройки › Лицензия».",
  "One-time purchase, no subscription. Paste your license key to unlock it":
    "Разовая покупка, без подписки. Вставьте лицензионный ключ, чтобы открыть эту функцию",
  "Custom roles": "Настраиваемые роли",
  "Decide what each member can see and do: sections, models, operations, and the fields, actions and segments they can use.":
    "Определите, что может видеть и делать каждый участник: разделы, модели, операции, а также доступные ему поля, действия и сегменты.",
  "Single sign-on": "Единый вход",
  "Let your team sign in with Google, Microsoft, Okta, GitHub or any OpenID Connect provider.":
    "Позвольте вашей команде входить через Google, Microsoft, Okta, GitHub или любого поставщика OpenID Connect.",
  "IP restriction": "Ограничение по IP",
  "Restrict the admin panel to the IP addresses you list, such as your office or your VPN.":
    "Ограничьте доступ к панели администрирования IP-адресами из вашего списка, например адресами офиса или VPN.",
  "An MCP server for your AI agents: scoped agent keys, human approval before an action runs, and a log of everything they did.":
    "MCP-сервер для ваших ИИ-агентов: ключи агентов с ограниченным доступом, одобрение человеком перед выполнением действия и журнал всего, что они сделали.",
  "This key is not valid. Check that you pasted it entirely.":
    "Этот ключ недействителен. Проверьте, что вы вставили его целиком.",
  "This does not look like a license key. Check that you pasted it entirely.":
    "Это не похоже на лицензионный ключ. Проверьте, что вы вставили его целиком.",
  "This license key is not valid.": "Этот лицензионный ключ недействителен.",
};
