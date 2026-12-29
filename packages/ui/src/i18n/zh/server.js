// Messages of the server (packages/backdesk/src), shown as they come: utils.getErrorMessage translates
// the ones written here, the others stay in English (a message that names a field or a status, an
// error of the database). Only what a user of the panel can meet is here, not the answers meant for
// a developer or an agent.
export default {
  "Invalid request": "请求无效",
  "Not authorized": "您无权执行此操作",
  "Not authenticated": "登录已失效",
  "Not found": "未找到",
  "Item not found": "未找到记录",
  "Request not found": "未找到请求",
  "This request has already been decided": "该请求已被处理",
  "No item selected": "未选择任何记录",
  "An error occured": "发生错误",
  "Request too large": "请求内容过大",
  "Your IP address is not allowed": "您的 IP 地址不在允许范围内",

  // Sign-in and confirmation
  "Email and password are required": "请填写邮箱地址和密码",
  "An email is required": "请填写邮箱地址",
  "Wrong email or password": "邮箱地址或密码错误",
  "Wrong or expired code": "验证码错误或已过期",
  "Wrong password or code": "密码或验证码错误",
  "Too many attempts, please retry in 15 minutes": "尝试次数过多，请 15 分钟后重试",
  "Your account has no password nor sign-in code to confirm who you are":
    "您的账户既没有密码也没有登录验证码，无法确认您的身份",
  "This field cannot be revealed": "此字段无法显示",

  // Records
  "An error occured when saving the item": "保存记录时发生错误",
  "Unable to update the model": "无法更新记录",
  "An error occured when deleting the items": "删除记录时发生错误",
  "Unable to delete the model items": "无法删除记录",
  "Invalid filters": "筛选条件无效",
  "Too many filters": "筛选条件过多",
  "Too many levels of filters": "筛选条件的层级过多",
  "Invalid segment": "细分无效",
  "Invalid action": "操作无效",
  "Invalid model": "模型无效",

  // Dashboards
  "Unknown chart": "未知图表",
  "The query of this chart failed (see the logs of the server)": "此图表的查询失败（请查看服务器日志）",

  // Collaboration
  "Unable to save the activity": "无法保存动态",
  "You can only delete your own conversations": "只能删除自己发起的对话",
  "You can only delete your own comments": "只能删除自己的评论",

  // Account, settings and agents
  "Unknown language": "未知语言",
  "The image must be a data:image/… URL or an https:// URL, 100 KB at most":
    "图片必须是 data:image/… 或 https:// 的 URL，且不超过 100 KB",
  "This license key is not valid": "此许可证密钥无效",
  "The agent needs a name": "智能体需要一个名称",
  "Agent key not found": "未找到智能体密钥",
  "Invalid expiration": "过期时间无效",
  "Choose at least one model (or \"*\")": "请至少选择一个模型（或 \"*\"）",
  "Free queries need a key with access to every model": "自由查询需要可访问所有模型的密钥",
  "Unable to list agent requests": "无法列出智能体的请求",
  "Unable to list agent logs": "无法列出智能体的日志",
};
