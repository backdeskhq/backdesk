// Lists of records, display of the values and filters (src/data, src/filters, src/modals/FiltersModal.jsx)
export default {
  // Table
  "No match for your search": "没有符合搜索的结果",
  "Nothing found for “{search}”": "未找到与“{search}”相关的内容",
  "Reset filters": "重置筛选条件",
  "No results match your filters": "没有符合筛选条件的结果",
  "Try to change or remove some filters.": "请尝试修改或移除部分筛选条件。",
  "No data yet": "暂无数据",
  "This model does not have any item yet.": "此模型还没有任何记录。",
  "Select all": "全选",
  "Select row": "选择此行",

  // Values
  "Open {name}": "打开：{name}",
  "Open item": "打开记录",
  yes: "是",
  no: "否",
  "[…] {count} item": { other: "[…] {count} 项" },
  "{…} {count} key": { other: "{…} {count} 个键" },

  // Pagination
  "{from}–{to} of {total} {name}": "第 {from}–{to} 条，共 {total} 条（{name}）",
  Rows: "每页行数",
  "Page {page} of {count}": "第 {page} 页，共 {count} 页",
  "Previous page": "上一页",
  "Next page": "下一页",

  // Toolbar and selection
  "Clear the search": "清除搜索",
  Filter: "筛选",
  "Selected items": "已选记录",
  "{count} {name} selected": "已选择 {count} 条（{name}）",
  "Loading the actions": "正在加载操作",
  "Export CSV": "导出 CSV",
  "Clear the selection": "清除选择",

  // Pages
  "No model is declared yet, or your role does not give access to any of them. Check the models passed to the package, or ask an admin to give your role access.":
    "尚未声明任何模型，或者您的角色无权访问任何模型。请检查传给软件包的模型，或联系管理员为您的角色授予访问权限。",

  // Filters
  Filters: "筛选条件",
  "Only show the {name} that match these conditions.": "仅显示符合以下条件的记录（{name}）。",
  "Clear all": "全部清除",
  "{count} filter without a value won’t be applied": {
    other: "{count} 个未填值的筛选条件不会生效",
  },
  "Apply {count} filter": { other: "应用 {count} 个筛选条件" },
  Where: "当",
  "Combine the filters with": "筛选条件的组合方式",
  and: "且",
  "Remove the group": "移除条件组",
  "Remove the filter": "移除筛选条件",
  "Add filter": "添加筛选条件",
  "Add group": "添加条件组",
  "Select a field": "选择字段",
  Operator: "运算符",
  "Select a value": "选择值",
  "Enter a value": "输入值",
  "Enter a number": "输入数字",

  // Operators of a filter
  is: "等于",
  "is not": "不等于",
  "is present": "有值",
  "is blank": "为空",
  "starts with": "开头是",
  "ends with": "结尾是",
  contains: "包含",
  "not contains": "不包含",
  "is true": "为真",
  "is false": "为假",
  "is greater than": "大于",
  "is less than": "小于",
  "is before": "早于",
  "is after": "晚于",
  "is today": "是今天",
  "was yesterday": "是昨天",
  "was in previous week": "在上周",
  "was in previous month": "在上个月",
  "was in previous year": "在去年",
  // Filter on several values, export of a whole list
  "is one of": "属于其中之一",
  "{count} item has been exported": {"other": "已导出 {count} 条记录"},
  "Only the first {count} items have been exported": "仅导出了前 {count} 条记录",
  // Ranges and periods of a filter
  "is between": "介于",
  "is in the last 7 days": "在最近 7 天内",
  "is in the last 30 days": "在最近 30 天内",
  "is this week": "在本周",
  "is this month": "在本月",
  "is this year": "在今年",
};
