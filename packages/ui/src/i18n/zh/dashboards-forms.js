// Dashboards and charts, form inputs, modals (src/dashboard, src/forms, src/modals)
export default {
  // Dashboards
  "{app} › Dashboard": "{app} › 仪表盘",
  "No dashboard yet": "暂无仪表盘",
  "Dashboards are declared in the code of your server, in the “dashboards” option: charts and lists on your models, the same in every environment.":
    "仪表盘在服务器代码的“dashboards”选项中声明：基于模型的图表和列表，在所有环境中保持一致。",
  "No dashboard has been declared for this admin panel yet.": "此管理后台尚未声明任何仪表盘。",
  "View all": "查看全部",
  "No overview page": "暂无概览页",
  "This dashboard is empty": "此仪表盘为空",
  "The overview of a model (key fields, charts and lists) is declared in the code of your server, in the “modelSettings” option.":
    "模型的概览（关键字段、图表和列表）在服务器代码的“modelSettings”选项中声明。",
  "The charts and lists of a dashboard are declared in the code of your server, in the “dashboards” option.":
    "仪表盘的图表和列表在服务器代码的“dashboards”选项中声明。",

  // Charts
  Day: "日",
  Week: "周",
  Month: "月",
  Year: "年",
  Timeframe: "时间范围",
  Live: "实时",
  "Updated every {count} second": { other: "每 {count} 秒更新一次" },
  "{percent}% of the objective": "目标的 {percent}%",
  "No data to show": "暂无可显示的数据",
  "Invalid response": "响应无效",
  "Invalid data format": "数据格式无效",
  "Unable to load this chart": "无法加载此图表",
  error: "错误",

  // Form inputs
  Copy: "复制",
  "Copy {label}": "复制：{label}",
  "Copy the value": "复制值",
  "Pick a date and time": "选择日期和时间",
  "Pick a date": "选择日期",
  Time: "时间",
  Now: "现在",
  Clear: "清除",
  "Clear the date": "清除日期",
  "Unmanaged field: {field}": "不支持的字段：{field}",
  "Unmanaged field: {field} ({type})": "不支持的字段：{field}（{type}）",
  "Select a value…": "请选择一个值…",
  "Select one or several values…": "请选择一个或多个值…",
  "Type a value and press Enter…": "输入值后按 Enter…",
  "Type a value and press Enter": "输入值后按 Enter",
  "Add “{value}”": "添加“{value}”",
  "Upload an image": "上传图片",
  "Change the image": "更换图片",
  Remove: "移除",
  "The image must be a PNG, JPEG, WebP or GIF file": "图片必须是 PNG、JPEG、WebP 或 GIF 文件",
  "The image could not be read, please try another one": "无法读取该图片，请换一张试试",
  "Cropped to a square and resized to {size}×{size}. You can also drop it on the image.":
    "图片将裁剪为正方形并缩放至 {size}×{size}。也可以直接把文件拖放到图片上。",
  "Invalid JSON: the last valid value is kept": "JSON 无效：已保留上一个有效值",
  "Unknown referenced model": "引用的模型未知",
  "Type to search…": "输入以搜索…",
  "Type to search": "输入以搜索",
  "No match": "无匹配结果",

  // Modals
  "Select…": "请选择…",
  "Required fields to continue": "请填写必填字段后继续",
  Submit: "提交",
  "The {name} has been created": "已创建：{name}",
  "Only show the required fields": "仅显示必填字段",
  "Access not allowed from here": "不允许从当前位置访问",
  "You are not allowed to access this admin panel from your current place. Ask the technical manager of your team.":
    "不允许从您当前所在的位置访问此管理后台。请联系团队的技术负责人。",
  "The server could not be reached": "无法连接服务器",
  "The server returned an error": "服务器返回了错误",
  "Reveal {field}": "显示值：{field}",
  "The value is shown to you only, and this is written in the audit trail.": "该值仅向您显示，此次查看会记入审计日志。",
  "To confirm it is you, we send a code to {email}.": "为确认是您本人，我们会向 {email} 发送验证码。",
  "Code received by email": "邮箱收到的验证码",
  "Your password": "您的密码",
  // Range of dates
  "Add a time": "添加时间",
};
