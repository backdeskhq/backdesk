// Settings and license screens (src/settings, src/license)
export default {
  // Layout and routes

  // General
  "Name and logo of this admin panel, visible by all its users. They are the {name} and {logo} options of your server: change them in your code and deploy, they are the same in every environment.":
    "此管理后台的名称和 Logo，对所有用户可见。它们对应服务器的 {name} 和 {logo} 选项：在代码中修改并部署即可，在所有环境中保持一致。",
  Name: "名称",
  "Shown in the sidebar, the login page and the browser tab.": "显示在侧边栏、登录页和浏览器标签页中。",
  Logo: "Logo",
  "Shown next to the name.": "显示在名称旁边。",
  "No logo: the first letter of the name is shown.": "未设置 Logo：显示名称的首字母。",
  Installation: "安装信息",
  "Everything is stored in your own database. Nothing leaves your server.":
    "所有内容都存储在您自己的数据库中，任何数据都不会离开您的服务器。",
  Database: "数据库",
  Package: "软件包",

  // Users
  "People who can open {app}. The list is the {option} option of your server: change it in your code and deploy, it is the same in every environment.":
    "可以打开 {app} 的人员。此列表对应服务器的 {option} 选项：在代码中修改并部署即可，在所有环境中保持一致。",
  "People who can open {app}. They sign in through your application, which also gives them their role. They appear here the first time they come.":
    "可以打开 {app} 的人员。他们通过您的应用登录，角色也由应用分配。首次访问后，他们会出现在这里。",
  Role: "角色",
  "Sign-in": "登录方式",
  Status: "状态",
  "Cannot sign in": "无法登录",
  Active: "有效",
  "Email code": "邮箱验证码",
  You: "我",

  // Roles
  "A custom role defines what its users can see and do: sections, models and operations. Roles are the {option} option of your server, the same in every environment. Admins always have full access.":
    "自定义角色决定其用户可以查看和执行的内容：版块、模型和数据操作。角色对应服务器的 {option} 选项，在所有环境中保持一致。管理员始终拥有全部权限。",
  "Without a custom role, a member sees all the data and dashboards, and has no access to the settings.":
    "没有自定义角色时，成员可以查看所有数据和仪表盘，但无法访问设置。",
  "The users of the roles below cannot sign in without the license.": "没有许可证时，以下角色的用户无法登录。",
  "No custom role yet": "暂无自定义角色",
  "Members see all the data and dashboards. Declare a role in the “roles” option of your server to limit what some users can see and do, then give it to them in “users”.":
    "成员可以查看所有数据和仪表盘。在服务器的“roles”选项中声明角色，以限制部分用户可以查看和执行的内容，然后在“users”中将角色分配给他们。",
  "No section": "无版块",
  "Dashboards: all": "仪表盘：全部",
  "Dashboards: none": "仪表盘：无",
  "Dashboards: none, except {list}": "仪表盘：仅 {list}",
  "Dashboards: all, without {list}": "仪表盘：全部，{list} 除外",
  "This role gives access to no model.": "此角色无权访问任何模型。",
  Model: "模型",
  Update: "更新",
  Segments: "细分",

  // Scope of an operation
  "Operation settings": "数据操作设置",
  Scope: "范围",
  "Only some of them": "仅部分",
  "Nothing to select on this model.": "此模型没有可选择的内容。",

  // AI agents
  "Let your AI agents work in this admin panel, under your control.": "让 AI 智能体在您的掌控下使用此管理后台。",
  "An MCP server mounted next to this admin panel: nothing to host, no data sent to a third party.":
    "与此管理后台一同挂载的 MCP 服务器：无需额外托管，数据不会发送给第三方。",
  "Agent keys limited to some models, read only or not, revocable at once.":
    "智能体密钥可限定于部分模型，可设为只读，并可随时立即吊销。",
  "Actions asked by an agent wait for the approval of a human.": "智能体请求的操作需等待人工批准。",
  "A log of every call made by an agent.": "记录智能体每一次调用的日志。",
  "Agents connect to the MCP server of this admin panel with a key. They see what their key allows, and a human approves the actions they ask to run.":
    "智能体使用密钥连接此管理后台的 MCP 服务器。它们只能看到密钥允许的内容，请求执行的操作须经人工批准。",
  Refresh: "刷新",
  "New agent key": "新建智能体密钥",
  "The MCP server is not available on this installation.": "此安装未提供 MCP 服务器。",
  "MCP endpoint": "MCP 端点",
  "the MCP endpoint": "MCP 端点",
  Section: "版块",
  "Agent keys": "智能体密钥",
  "Pending approvals": "待批准",
  "dddd, MMMM Do YYYY, HH:mm:ss": "YYYY[年]M[月]D[日]dddd HH:mm:ss",

  "No agent key yet": "暂无智能体密钥",
  "Create a key to connect an AI agent (Claude, Cursor, your own agent…) to this admin panel through its MCP server.":
    "创建密钥，即可通过 MCP 服务器将 AI 智能体（Claude、Cursor、您自己的智能体…）连接到此管理后台。",
  Access: "访问权限",
  "Last used": "最近使用",
  Expires: "过期时间",
  "Created {when} by {name}": "{name} 创建于 {when}",
  "Created {when}": "创建于 {when}",
  "All the models": "所有模型",
  "No model": "无模型",
  "Read and propose actions": "读取并请求操作",
  "Read only": "只读",
  "Free queries": "自由查询",
  Never: "从不",
  Expired: "已过期",
  "Actions for {name}": "操作：{name}",
  Revoke: "吊销",
  "Revoke the agent key": "吊销智能体密钥",
  "The agent using “{name}” loses its access at once. This cannot be undone.":
    "使用“{name}”的智能体将立即失去访问权限。此操作无法撤销。",
  "The agent key has been revoked": "智能体密钥已吊销",

  "No pending request": "暂无待处理的请求",
  "When an agent asks to run an action, it waits here until someone approves or rejects it.":
    "智能体请求执行操作时，请求会在这里等待，直到有人批准或拒绝。",
  "Approvals are not available": "批准功能不可用",
  "This installation has no agent store: agents can read the data but cannot ask to run actions.":
    "此安装没有智能体存储：智能体可以读取数据，但无法请求执行操作。",
  "{agent} wants to run {action}": "{agent} 请求执行 {action}",
  "Unknown agent": "未知智能体",
  "Waiting for approval": "等待批准",
  "Your role does not allow you to run this action": "您的角色无权执行此操作",
  Reject: "拒绝",
  Approve: "批准",
  "Reject the request": "拒绝请求",
  "“{action}” will not run. The agent is told so.": "“{action}”将不会执行，智能体会收到通知。",
  "Reason (optional)": "原因（可选）",
  "Approve this action?": "批准此操作？",
  "“{action}” will run now on {count} item, on behalf of the agent “{agent}”.": {
    other: "将立即代表智能体“{agent}”对 {count} 条记录执行“{action}”。",
  },
  unknown: "未知",
  "Approve and run": "批准并执行",
  "The action has been approved but failed: {error}": "操作已批准，但执行失败：{error}",
  "unknown error": "未知错误",
  "The action has been run": "操作已执行",
  "The request has been rejected": "请求已拒绝",

  "No agent activity yet": "暂无智能体动态",
  "Every call of an agent is logged here.": "智能体的每一次调用都会记录在这里。",
  When: "时间",
  Agent: "智能体",
  Tool: "工具",
  Result: "结果",
  Duration: "耗时",
  Success: "成功",

  // Agent key modals
  "A key lets one AI agent reach this admin panel through its MCP server. Create one key per agent, so each can be revoked on its own.":
    "一个密钥可让一个 AI 智能体通过 MCP 服务器访问此管理后台。请为每个智能体单独创建密钥，以便分别吊销。",
  "Create the key": "创建密钥",
  "Shown in the approvals and in the agent activity.": "显示在批准请求和智能体动态中。",
  "ex: Support assistant": "例如：客服助手",
  Models: "模型",
  "The agent reads the data and can ask to run your actions: a human approves each action before it runs. It never edits a record itself.":
    "智能体可以读取数据，并可请求执行您的操作：每个操作在执行前都须经人工批准。它不会自行编辑任何记录。",
  "The agent can only read the data.": "智能体只能读取数据。",
  "The agent writes its own read-only queries (SQL, or an aggregation pipeline with MongoDB): joins and totals in one query. It can read every table and every column of your database, not only your models.":
    "智能体自行编写只读查询（SQL，或 MongoDB 的聚合管道）：一次查询即可完成关联和汇总。它可以读取数据库中的所有表和所有列，而不仅限于您的模型。",
  "Allow free read-only queries": "允许只读的自由查询",
  Expiration: "过期时间",
  "30 days": "30 天",
  "90 days": "90 天",
  "1 year": "1 年",
  "Add this to the MCP settings of your editor (ex: {path}).": "将以下内容添加到编辑器的 MCP 设置中（例如：{path}）。",
  "Run this command in your terminal.": "在终端中运行此命令。",
  "Add this to {file} (it uses the {bridge} bridge).": "将以下内容添加到 {file}（它使用 {bridge} 桥接）。",
  "Agent key created: {name}": "已创建智能体密钥：{name}",
  "I have copied the token": "我已复制令牌",
  "This token is shown {once}: only its hash is stored. Copy it now and keep it in a safe place.":
    "此令牌{once}：系统只存储它的哈希值。请立即复制并妥善保管。",
  "only once": "仅显示一次",
  "Agent token": "智能体令牌",
  "the agent token": "智能体令牌",
  "Connect your agent": "连接智能体",
  "MCP client": "MCP 客户端",
  "the configuration": "配置",

  // License
  "{brand} is free for small teams. The Pro license is a one-time purchase, verified on your server: no account, no call to a license server.":
    "{brand} 对小型团队免费。Pro 许可证为一次性购买，在您的服务器上验证：无需账户，也不会请求许可证服务器。",
  "Current plan": "当前方案",
  Free: "免费版",
  "The license key of this installation is not valid.": "此安装的许可证密钥无效。",
  "Licensed to": "授权给",
  Projects: "项目",
  Unlimited: "不限",
  Validity: "有效期",
  "Never expires, every version included": "永不过期，包含所有版本",
  "Remove the key": "移除密钥",
  "Remove the license key": "移除许可证密钥",
  "This admin panel goes back to the free plan: AI agents stop working and the users with a custom role cannot sign in anymore. If your server restricts the admin to some IP addresses, nobody can come in until a key is set in its options. Nothing is deleted, and you can paste the key again at any time.":
    "此管理后台将恢复为免费方案：AI 智能体停止工作，使用自定义角色的用户将无法登录。如果服务器将管理后台限制为部分 IP 地址，在其选项中设置密钥之前，任何人都无法进入。不会删除任何内容，您可以随时重新粘贴密钥。",
  "The license key has been removed": "许可证密钥已移除",
  "Replace the key": "更换密钥",
  "License key": "许可证密钥",
  "Paste the key you received by email. It can also be set in your code or with an environment variable.":
    "请粘贴您通过邮件收到的密钥。也可以在代码中或通过环境变量设置。",
  "What Pro unlocks": "Pro 解锁的功能",
  Feature: "功能",
  Included: "已包含",
  "Not included": "未包含",
  "Data: create, update, delete, filters, segments, actions, CSV export":
    "数据：创建、更新、删除、筛选、细分、操作、CSV 导出",
  "Dashboards and charts, model settings, collaboration": "仪表盘和图表、模型设置、协作",
  "Unlimited users": "用户数不限",
  "Custom roles (per-model permissions)": "自定义角色（按模型设置权限）",
  "AI agents: MCP server, agent keys, human approvals, agent logs":
    "AI 智能体：MCP 服务器、智能体密钥、人工批准、智能体日志",
  "IP restriction: the admin only answers to the addresses you list":
    "IP 限制：管理后台只响应您列出的地址",
  "Single sign-on: Google, Microsoft, Okta, GitHub, OpenID Connect":
    "单点登录：Google、Microsoft、Okta、GitHub、OpenID Connect",

  // License key form, upgrade notice and dialog
  "Buy a license": "购买许可证",
  "The license has been activated": "许可证已激活",
  Activate: "激活",
  "{feature} is a Pro feature": "{feature}：Pro 功能",
  "This is a Pro feature": "这是 Pro 功能",
  "This needs a Pro license.": "此功能需要 Pro 许可证。",
  "The license is a one-time purchase, verified offline.": "许可证为一次性购买，离线验证。",
  "Already have a key? Paste it here": "已有密钥？粘贴到这里",
  "Ask an admin to activate a license in Settings › License.": "请联系管理员在“设置 › 许可证”中激活许可证。",
  "One-time purchase, no subscription. Paste your license key to unlock it":
    "一次性购买，无需订阅。粘贴许可证密钥即可解锁",
  "Custom roles": "自定义角色",
  "Decide what each member can see and do: sections, models, operations, and the fields, actions and segments they can use.":
    "决定每位成员可以查看和执行的内容：版块、模型、数据操作，以及可以使用的字段、操作和细分。",
  "Single sign-on": "单点登录",
  "Let your team sign in with Google, Microsoft, Okta, GitHub or any OpenID Connect provider.":
    "让团队通过 Google、Microsoft、Okta、GitHub 或任何 OpenID Connect 提供商登录。",
  "IP restriction": "IP 限制",
  "Restrict the admin panel to the IP addresses you list, such as your office or your VPN.":
    "将管理后台限制为您列出的 IP 地址，例如办公室或 VPN 的地址。",
  "An MCP server for your AI agents: scoped agent keys, human approval before an action runs, and a log of everything they did.":
    "面向 AI 智能体的 MCP 服务器：限定范围的智能体密钥、操作执行前的人工批准，以及记录其所有行为的日志。",
  "This key is not valid. Check that you pasted it entirely.": "此密钥无效。请确认已完整粘贴。",
  "This does not look like a license key. Check that you pasted it entirely.":
    "这看起来不像许可证密钥。请确认已完整粘贴。",
  "This license key is not valid.": "此许可证密钥无效。",
};
