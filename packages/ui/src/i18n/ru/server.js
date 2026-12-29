// Messages of the server (packages/backdesk/src), shown as they come: utils.getErrorMessage translates
// the ones written here, the others stay in English (a message that names a field or a status, an
// error of the database). Only what a user of the panel can meet is here, not the answers meant for
// a developer or an agent.
export default {
  "Invalid request": "Недопустимый запрос",
  "Not authorized": "У вас нет доступа к этому действию",
  "Not authenticated": "Вы не вошли в систему",
  "Not found": "Не найдено",
  "Item not found": "Запись не найдена",
  "Request not found": "Запрос не найден",
  "This request has already been decided": "Решение по этому запросу уже принято",
  "No item selected": "Не выбрано ни одной записи",
  "An error occured": "Произошла ошибка",
  "Request too large": "Слишком большой запрос",
  "Your IP address is not allowed": "Доступ с вашего IP-адреса не разрешён",

  // Sign-in and confirmation
  "Email and password are required": "Укажите адрес электронной почты и пароль",
  "An email is required": "Укажите адрес электронной почты",
  "Wrong email or password": "Неверный адрес электронной почты или пароль",
  "Wrong or expired code": "Неверный или просроченный код",
  "Wrong password or code": "Неверный пароль или код",
  "Too many attempts, please retry in 15 minutes": "Слишком много попыток, повторите через 15 минут",
  "Your account has no password nor sign-in code to confirm who you are":
    "У вашего аккаунта нет ни пароля, ни кода для входа, чтобы подтвердить вашу личность",
  "This field cannot be revealed": "Значение этого поля нельзя показать",

  // Records
  "An error occured when saving the item": "При сохранении записи произошла ошибка",
  "Unable to update the model": "Не удалось изменить запись",
  "An error occured when deleting the items": "При удалении записей произошла ошибка",
  "Unable to delete the model items": "Не удалось удалить записи",
  "Invalid filters": "Недопустимые фильтры",
  "Too many filters": "Слишком много фильтров",
  "Too many levels of filters": "Слишком много уровней фильтров",
  "Invalid segment": "Недопустимый сегмент",
  "Invalid action": "Недопустимое действие",
  "Invalid model": "Недопустимая модель",

  // Dashboards
  "Unknown chart": "Неизвестный график",
  "The query of this chart failed (see the logs of the server)":
    "Не удалось выполнить запрос этого графика (см. журналы сервера)",

  // Collaboration
  "Unable to save the activity": "Не удалось сохранить активность",
  "You can only delete your own conversations": "Вы можете удалять только свои обсуждения",
  "You can only delete your own comments": "Вы можете удалять только свои комментарии",

  // Account, settings and agents
  "Unknown language": "Неизвестный язык",
  "The image must be a data:image/… URL or an https:// URL, 100 KB at most":
    "Изображение должно быть URL вида data:image/… или https://, не более 100 КБ",
  "This license key is not valid": "Этот лицензионный ключ недействителен",
  "The agent needs a name": "У агента должно быть имя",
  "Agent key not found": "Ключ агента не найден",
  "Invalid expiration": "Недопустимый срок действия",
  "Choose at least one model (or \"*\")": "Выберите хотя бы одну модель (или \"*\")",
  "Free queries need a key with access to every model":
    "Для произвольных запросов нужен ключ с доступом ко всем моделям",
  "Unable to list agent requests": "Не удалось получить список запросов агентов",
  "Unable to list agent logs": "Не удалось получить журналы агентов",
};
