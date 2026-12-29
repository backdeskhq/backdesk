// Shell of the app, sign-in pages, shared components and helpers
// (src/App.jsx, src/shell, src/auth, src/feedback, src/layout, src/ui, src/helpers)
export default {
  // Screens shown instead of the app (src/App.jsx, src/shell/AppShell.jsx)
  "Add your first user": "添加第一个用户",
  "{name} is mounted, but nobody can sign in yet. Declare who has access in the options, then restart your server:":
    "{name} 已挂载，但目前还没有人可以登录。请在选项中声明谁有访问权限，然后重启服务器：",
  "You can also plug your own login with the {auth} option.": "也可以通过 {auth} 选项接入您自己的登录方式。",
  "Sign in to your application first": "请先登录您的应用",
  "Sign in": "登录",
  "{name} uses the session of your application. Sign in there with an account allowed to open this admin panel.":
    "{name} 使用您应用的会话。请在应用中使用有权打开此管理后台的账户登录。",
  "{name} uses the session of your application. Sign in there with an account allowed to open this admin panel, then reload this page.":
    "{name} 使用您应用的会话。请在应用中使用有权打开此管理后台的账户登录，然后刷新此页面。",
  "A Pro license is needed": "需要 Pro 许可证",
  "Your account has a custom role, and custom roles need a Pro license. Ask an admin of {name} to add a license key.":
    "您的账户使用了自定义角色，而自定义角色需要 Pro 许可证。请联系 {name} 的管理员添加许可证密钥。",
  "This admin panel is restricted to some IP addresses ({authorizedIps} option), which needs a Pro license. Until one is set, nobody can come in.":
    "此管理后台仅限部分 IP 地址访问（{authorizedIps} 选项），该功能需要 Pro 许可证。在设置许可证之前，任何人都无法进入。",
  "Set the key with the {license} option of the server or the {variable} environment variable, or remove {authorizedIps}.":
    "请通过服务器的 {license} 选项或环境变量 {variable} 设置密钥，或者移除 {authorizedIps}。",
  "The admin panel could not be loaded": "无法加载管理后台",
  "Close menu": "关闭菜单",
  "Open menu": "打开菜单",
  "Nothing to show yet": "暂无可显示的内容",
  "Your role does not give access to any section of this admin panel. Ask an admin to change it.":
    "您的角色无权访问此管理后台的任何版块。请联系管理员修改。",
  "Unable to reach the server": "无法连接服务器",

  // Sidebar (src/shell/Sidebar.jsx)
  Updates: "更新",
  "All activities": "全部动态",
  "Data operations": "数据操作",
  Discussions: "讨论",
  Mentions: "提及",
  "Log out": "退出登录",
  "Pro license of {email}": "{email} 的 Pro 许可证",
  "Licensed to {email}": "已授权给 {email}",
  "Back to app": "返回应用",
  "My account": "我的账户",
  Main: "主导航",
  "Search or jump to…": "搜索或跳转…",

  // Command palette (src/shell/CommandPalette.jsx, src/ui/command.jsx)
  "Command palette": "命令面板",
  "Search or type a command…": "搜索或输入命令…",
  "No results for “{query}”": "没有与“{query}”相关的结果",
  "Search in": "搜索范围",
  "Search “{query}” in {name}": "在 {name} 中搜索“{query}”",
  "Settings › {page}": "设置 › {page}",
  "See the users": "查看用户",
  "Use the system theme": "跟随系统主题",
  "Switch to the dark theme": "切换到深色主题",
  "Switch to the light theme": "切换到浅色主题",
  navigate: "选择",
  open: "打开",

  // Theme (src/ui/theme.jsx)
  Theme: "主题",
  System: "跟随系统",
  Light: "浅色",
  Dark: "深色",

  // Sign-in (src/auth)
  "Powered by {name}": "由 {name} 提供支持",
  Login: "登录",
  "Log in to {name}": "登录 {name}",
  "you@company.com": "you@company.com",
  "Log in": "登录",
  "Continue with {name}": "使用 {name} 继续",
  "Enter your code": "输入验证码",
  "If {email} can sign in with a code, we just sent it. It is valid for 10 minutes.":
    "如果 {email} 可以使用验证码登录，我们已将验证码发出，10 分钟内有效。",
  "6-digit code": "6 位验证码",
  "Use another email": "使用其他邮箱",
  "Send a new code": "重新发送验证码",
  "We send you a code by email, no password needed.": "我们会通过邮箱向您发送验证码，无需密码。",
  "Use a password instead": "改用密码登录",
  "Email me a code instead": "改用邮箱验证码登录",
  "This account is not allowed to open this admin panel. Ask an admin to add your email address.":
    "此账户无权打开此管理后台。请联系管理员添加您的邮箱地址。",
  "Your identity provider has not verified your email address.": "您的身份提供商尚未验证您的邮箱地址。",
  "Your identity provider did not share an email address.": "您的身份提供商未提供邮箱地址。",
  "Sign in with an account of your organization.": "请使用您所在组织的账户登录。",
  "This sign-in has expired. Try again.": "本次登录已过期，请重试。",
  "The answer of your identity provider could not be verified. Try again.": "无法验证身份提供商的响应，请重试。",
  "The sign-in was cancelled.": "登录已取消。",
  "Your identity provider could not be reached. Try again in a moment.": "无法连接您的身份提供商，请稍后重试。",
  "This account needs a Pro license on this admin panel. Ask an admin.":
    "此账户需要此管理后台具备 Pro 许可证。请联系管理员。",
  "This way of signing in is not available.": "此登录方式不可用。",
  "Single sign-on is not set up correctly on the server.": "服务器上的单点登录（SSO）配置不正确。",

  // Shared components (src/feedback, src/layout, src/ui)
  Breadcrumb: "面包屑导航",
  Dismiss: "关闭",
  "Select...": "请选择...",
  "No options": "无可选项",
  "Loading...": "正在加载...",
  "Create \"{value}\"": "创建“{value}”",

  // Helpers (src/helpers)
  "Copied to the clipboard": "已复制到剪贴板",
  "The text could not be copied": "无法复制文本",
  "Please confirm": "请确认",
  "Are you sure?": "确定要继续吗？",
  Confirm: "确认",
  "Your request has been successfully processed": "您的请求已处理成功",
  "You are not authorized to execute this action": "您无权执行此操作",
};
