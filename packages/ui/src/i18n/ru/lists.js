// Lists of records, display of the values and filters (src/data, src/filters, src/modals/FiltersModal.jsx)
export default {
  // Table
  "No match for your search": "По вашему запросу ничего не найдено",
  "Nothing found for “{search}”": "По запросу «{search}» ничего не найдено",
  "Reset filters": "Сбросить фильтры",
  "No results match your filters": "Нет результатов, соответствующих вашим фильтрам",
  "Try to change or remove some filters.": "Попробуйте изменить или убрать некоторые фильтры.",
  "No data yet": "Данных пока нет",
  "This model does not have any item yet.": "В этой модели пока нет записей.",
  "Select all": "Выбрать все",
  "Select row": "Выбрать строку",

  // Values
  "Open {name}": "Открыть: {name}",
  "Open item": "Открыть запись",
  yes: "да",
  no: "нет",
  "[…] {count} item": {
    one: "[…] {count} элемент",
    few: "[…] {count} элемента",
    many: "[…] {count} элементов",
    other: "[…] {count} элемента",
  },
  "{…} {count} key": {
    one: "{…} {count} ключ",
    few: "{…} {count} ключа",
    many: "{…} {count} ключей",
    other: "{…} {count} ключа",
  },

  // Pagination
  "{from}–{to} of {total} {name}": "{from}–{to} из {total} ({name})",
  Rows: "Строк",
  "Page {page} of {count}": "Страница {page} из {count}",
  "Previous page": "Предыдущая страница",
  "Next page": "Следующая страница",

  // Toolbar and selection
  "Clear the search": "Очистить поиск",
  Filter: "Фильтр",
  "Selected items": "Выбранные записи",
  "{count} {name} selected": "Выбрано: {count} ({name})",
  "Loading the actions": "Загрузка действий",
  "Export CSV": "Экспорт в CSV",
  "Clear the selection": "Снять выделение",

  // Pages
  "No model is declared yet, or your role does not give access to any of them. Check the models passed to the package, or ask an admin to give your role access.":
    "Пока не объявлено ни одной модели, или ваша роль не даёт доступа ни к одной из них. Проверьте модели, переданные пакету, или попросите администратора дать доступ вашей роли.",

  // Filters
  Filters: "Фильтры",
  "Only show the {name} that match these conditions.": "Показывать только записи, соответствующие этим условиям ({name}).",
  "Clear all": "Очистить все",
  "{count} filter without a value won’t be applied": {
    one: "{count} фильтр без значения не будет применён",
    few: "{count} фильтра без значения не будут применены",
    many: "{count} фильтров без значения не будут применены",
    other: "{count} фильтра без значения не будет применено",
  },
  "Apply {count} filter": {
    one: "Применить {count} фильтр",
    few: "Применить {count} фильтра",
    many: "Применить {count} фильтров",
    other: "Применить {count} фильтра",
  },
  Where: "Где",
  "Combine the filters with": "Объединять фильтры через",
  and: "и",
  "Remove the group": "Убрать группу",
  "Remove the filter": "Убрать фильтр",
  "Add filter": "Добавить фильтр",
  "Add group": "Добавить группу",
  "Select a field": "Выберите поле",
  Operator: "Оператор",
  "Select a value": "Выберите значение",
  "Enter a value": "Введите значение",
  "Enter a number": "Введите число",

  // Operators of a filter
  is: "равно",
  "is not": "не равно",
  "is present": "заполнено",
  "is blank": "пусто",
  "starts with": "начинается с",
  "ends with": "заканчивается на",
  contains: "содержит",
  "not contains": "не содержит",
  "is true": "истинно",
  "is false": "ложно",
  "is greater than": "больше",
  "is less than": "меньше",
  "is before": "раньше",
  "is after": "позже",
  "is today": "сегодня",
  "was yesterday": "вчера",
  "was in previous week": "на прошлой неделе",
  "was in previous month": "в прошлом месяце",
  "was in previous year": "в прошлом году",
  // Filter on several values, export of a whole list
  "is one of": "одно из",
  "{count} item has been exported": {"one": "Экспортирована {count} запись", "few": "Экспортировано {count} записи", "many": "Экспортировано {count} записей", "other": "Экспортировано {count} записи"},
  "Only the first {count} items have been exported": "Экспортированы только первые записи: {count}",
  // Ranges and periods of a filter
  "is between": "между",
  "is in the last 7 days": "за последние 7 дней",
  "is in the last 30 days": "за последние 30 дней",
  "is this week": "на этой неделе",
  "is this month": "в этом месяце",
  "is this year": "в этом году",
};
