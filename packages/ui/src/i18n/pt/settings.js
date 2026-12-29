// Settings and license screens (src/settings, src/license)
export default {
  // Layout and routes

  // General
  "Name and logo of this admin panel, visible by all its users. They are the {name} and {logo} options of your server: change them in your code and deploy, they are the same in every environment.":
    "Nome e logo deste painel de administração, visíveis para todos os seus usuários. São as opções {name} e {logo} do seu servidor: altere-as no seu código e faça o deploy, elas são as mesmas em todos os ambientes.",
  Name: "Nome",
  "Shown in the sidebar, the login page and the browser tab.":
    "Mostrado na barra lateral, na página de login e na aba do navegador.",
  Logo: "Logo",
  "Shown next to the name.": "Mostrado ao lado do nome.",
  "No logo: the first letter of the name is shown.": "Sem logo: a primeira letra do nome é mostrada.",
  Installation: "Instalação",
  "Everything is stored in your own database. Nothing leaves your server.":
    "Tudo é armazenado no seu próprio banco de dados. Nada sai do seu servidor.",
  Database: "Banco de dados",
  Package: "Pacote",

  // Users
  "People who can open {app}. The list is the {option} option of your server: change it in your code and deploy, it is the same in every environment.":
    "As pessoas que podem abrir {app}. A lista é a opção {option} do seu servidor: altere-a no seu código e faça o deploy, ela é a mesma em todos os ambientes.",
  "People who can open {app}. They sign in through your application, which also gives them their role. They appear here the first time they come.":
    "As pessoas que podem abrir {app}. Elas entram pelo seu aplicativo, que também define a função de cada uma. Elas aparecem aqui na primeira visita.",
  Role: "Função",
  "Sign-in": "Login",
  Status: "Status",
  "Cannot sign in": "Não pode entrar",
  Active: "Ativo",
  "Email code": "Código por e-mail",
  You: "Você",

  // Roles
  "A custom role defines what its users can see and do: sections, models and operations. Roles are the {option} option of your server, the same in every environment. Admins always have full access.":
    "Uma função personalizada define o que seus usuários podem ver e fazer: seções, modelos e operações. As funções são a opção {option} do seu servidor, a mesma em todos os ambientes. Os admins sempre têm acesso total.",
  "Without a custom role, a member sees all the data and dashboards, and has no access to the settings.":
    "Sem função personalizada, um membro vê todos os dados e todos os dashboards, e não tem acesso às configurações.",
  "The users of the roles below cannot sign in without the license.":
    "Os usuários das funções abaixo não podem entrar sem a licença.",
  "No custom role yet": "Nenhuma função personalizada ainda",
  "Members see all the data and dashboards. Declare a role in the “roles” option of your server to limit what some users can see and do, then give it to them in “users”.":
    "Os membros veem todos os dados e todos os dashboards. Declare uma função na opção “roles” do seu servidor para limitar o que alguns usuários podem ver e fazer, depois atribua essa função a eles em “users”.",
  "No section": "Nenhuma seção",
  "Dashboards: all": "Dashboards: todos",
  "Dashboards: none": "Dashboards: nenhum",
  "Dashboards: none, except {list}": "Dashboards: nenhum, exceto {list}",
  "Dashboards: all, without {list}": "Dashboards: todos, exceto {list}",
  "This role gives access to no model.": "Esta função não dá acesso a nenhum modelo.",
  Model: "Modelo",
  Update: "Editar",
  Segments: "Segmentos",

  // Scope of an operation
  "Operation settings": "Configurações da operação",
  Scope: "Escopo",
  "Only some of them": "Apenas alguns",
  "Nothing to select on this model.": "Nada para selecionar neste modelo.",

  // AI agents
  "Let your AI agents work in this admin panel, under your control.":
    "Deixe seus agentes de IA trabalharem neste painel de administração, sob o seu controle.",
  "An MCP server mounted next to this admin panel: nothing to host, no data sent to a third party.":
    "Um servidor MCP montado ao lado deste painel de administração: nada para hospedar, nenhum dado enviado a terceiros.",
  "Agent keys limited to some models, read only or not, revocable at once.":
    "Chaves de agente limitadas a alguns modelos, somente leitura ou não, revogáveis imediatamente.",
  "Actions asked by an agent wait for the approval of a human.":
    "As ações solicitadas por um agente aguardam a aprovação de um humano.",
  "A log of every call made by an agent.": "Um log de cada chamada feita por um agente.",
  "Agents connect to the MCP server of this admin panel with a key. They see what their key allows, and a human approves the actions they ask to run.":
    "Os agentes se conectam ao servidor MCP deste painel de administração com uma chave. Eles veem o que a chave permite, e um humano aprova as ações que eles pedem para executar.",
  Refresh: "Atualizar",
  "New agent key": "Nova chave de agente",
  "The MCP server is not available on this installation.": "O servidor MCP não está disponível nesta instalação.",
  "MCP endpoint": "Endpoint MCP",
  "the MCP endpoint": "o endpoint MCP",
  Section: "Seção",
  "Agent keys": "Chaves de agente",
  "Pending approvals": "Aprovações pendentes",
  "dddd, MMMM Do YYYY, HH:mm:ss": "dddd, D [de] MMMM [de] YYYY, HH:mm:ss",

  "No agent key yet": "Nenhuma chave de agente ainda",
  "Create a key to connect an AI agent (Claude, Cursor, your own agent…) to this admin panel through its MCP server.":
    "Crie uma chave para conectar um agente de IA (Claude, Cursor, seu próprio agente…) a este painel de administração pelo servidor MCP dele.",
  Access: "Acesso",
  "Last used": "Último uso",
  Expires: "Expiração",
  "Created {when} by {name}": "Criada {when} por {name}",
  "Created {when}": "Criada {when}",
  "All the models": "Todos os modelos",
  "No model": "Nenhum modelo",
  "Read and propose actions": "Ler e propor ações",
  "Read only": "Somente leitura",
  "Free queries": "Consultas livres",
  Never: "Nunca",
  Expired: "Expirada",
  "Actions for {name}": "Ações para {name}",
  Revoke: "Revogar",
  "Revoke the agent key": "Revogar a chave de agente",
  "The agent using “{name}” loses its access at once. This cannot be undone.":
    "O agente que usa “{name}” perde o acesso imediatamente. Esta ação não pode ser desfeita.",
  "The agent key has been revoked": "A chave de agente foi revogada",

  "No pending request": "Nenhuma solicitação pendente",
  "When an agent asks to run an action, it waits here until someone approves or rejects it.":
    "Quando um agente pede para executar uma ação, ela aguarda aqui até que alguém a aprove ou rejeite.",
  "Approvals are not available": "As aprovações não estão disponíveis",
  "This installation has no agent store: agents can read the data but cannot ask to run actions.":
    "Esta instalação não tem armazenamento para os agentes: eles podem ler os dados, mas não podem pedir para executar ações.",
  "{agent} wants to run {action}": "{agent} pede para executar {action}",
  "Unknown agent": "Agente desconhecido",
  "Waiting for approval": "Aguardando aprovação",
  "Your role does not allow you to run this action": "Sua função não permite que você execute esta ação",
  Reject: "Rejeitar",
  Approve: "Aprovar",
  "Reject the request": "Rejeitar a solicitação",
  "“{action}” will not run. The agent is told so.": "“{action}” não será executada. O agente é informado.",
  "Reason (optional)": "Motivo (opcional)",
  "Approve this action?": "Aprovar esta ação?",
  "“{action}” will run now on {count} item, on behalf of the agent “{agent}”.": [
    "“{action}” será executada agora em {count} item, em nome do agente “{agent}”.",
    "“{action}” será executada agora em {count} itens, em nome do agente “{agent}”.",
  ],
  unknown: "desconhecido",
  "Approve and run": "Aprovar e executar",
  "The action has been approved but failed: {error}": "A ação foi aprovada, mas falhou: {error}",
  "unknown error": "erro desconhecido",
  "The action has been run": "A ação foi executada",
  "The request has been rejected": "A solicitação foi rejeitada",

  "No agent activity yet": "Nenhuma atividade de agente ainda",
  "Every call of an agent is logged here.": "Cada chamada de um agente é registrada aqui.",
  When: "Data",
  Agent: "Agente",
  Tool: "Ferramenta",
  Result: "Resultado",
  Duration: "Duração",
  Success: "Sucesso",

  // Agent key modals
  "A key lets one AI agent reach this admin panel through its MCP server. Create one key per agent, so each can be revoked on its own.":
    "Uma chave permite que um agente de IA acesse este painel de administração pelo servidor MCP dele. Crie uma chave por agente, para poder revogar cada uma separadamente.",
  "Create the key": "Criar a chave",
  "Shown in the approvals and in the agent activity.": "Mostrado nas aprovações e na atividade dos agentes.",
  "ex: Support assistant": "ex.: Assistente de suporte",
  Models: "Modelos",
  "The agent reads the data and can ask to run your actions: a human approves each action before it runs. It never edits a record itself.":
    "O agente lê os dados e pode pedir para executar suas ações: um humano aprova cada ação antes da execução. Ele nunca edita um item por conta própria.",
  "The agent can only read the data.": "O agente só pode ler os dados.",
  "The agent writes its own read-only queries (SQL, or an aggregation pipeline with MongoDB): joins and totals in one query. It can read every table and every column of your database, not only your models.":
    "O agente escreve suas próprias consultas somente leitura (SQL, ou um pipeline de agregação com MongoDB): junções e totais em uma única consulta. Ele pode ler todas as tabelas e todas as colunas do seu banco de dados, não apenas os seus modelos.",
  "Allow free read-only queries": "Permitir consultas livres somente leitura",
  Expiration: "Expiração",
  "30 days": "30 dias",
  "90 days": "90 dias",
  "1 year": "1 ano",
  "Add this to the MCP settings of your editor (ex: {path}).":
    "Adicione isto às configurações MCP do seu editor (ex.: {path}).",
  "Run this command in your terminal.": "Execute este comando no seu terminal.",
  "Add this to {file} (it uses the {bridge} bridge).": "Adicione isto a {file} (usa a ponte {bridge}).",
  "Agent key created: {name}": "Chave de agente criada: {name}",
  "I have copied the token": "Copiei o token",
  "This token is shown {once}: only its hash is stored. Copy it now and keep it in a safe place.":
    "Este token é mostrado {once}: apenas o hash dele é armazenado. Copie-o agora e guarde-o em um lugar seguro.",
  "only once": "uma única vez",
  "Agent token": "Token do agente",
  "the agent token": "o token do agente",
  "Connect your agent": "Conectar seu agente",
  "MCP client": "Cliente MCP",
  "the configuration": "a configuração",

  // License
  "{brand} is free for small teams. The Pro license is a one-time purchase, verified on your server: no account, no call to a license server.":
    "{brand} é gratuito para equipes pequenas. A licença Pro é uma compra única, verificada no seu servidor: sem conta, sem chamada a um servidor de licenças.",
  "Current plan": "Plano atual",
  Free: "Gratuito",
  "The license key of this installation is not valid.": "A chave de licença desta instalação não é válida.",
  "Licensed to": "Licenciado para",
  Projects: "Projetos",
  Unlimited: "Ilimitado",
  Validity: "Validade",
  "Never expires, every version included": "Nunca expira, todas as versões incluídas",
  "Remove the key": "Remover a chave",
  "Remove the license key": "Remover a chave de licença",
  "This admin panel goes back to the free plan: AI agents stop working and the users with a custom role cannot sign in anymore. If your server restricts the admin to some IP addresses, nobody can come in until a key is set in its options. Nothing is deleted, and you can paste the key again at any time.":
    "Este painel de administração volta ao plano gratuito: os agentes de IA param de funcionar e os usuários com função personalizada não podem mais entrar. Se o seu servidor restringe o admin a alguns endereços IP, ninguém pode entrar até que uma chave seja definida nas opções dele. Nada é excluído, e você pode colar a chave novamente a qualquer momento.",
  "The license key has been removed": "A chave de licença foi removida",
  "Replace the key": "Substituir a chave",
  "License key": "Chave de licença",
  "Paste the key you received by email. It can also be set in your code or with an environment variable.":
    "Cole a chave que você recebeu por e-mail. Ela também pode ser definida no seu código ou com uma variável de ambiente.",
  "What Pro unlocks": "O que o Pro desbloqueia",
  Feature: "Recurso",
  Included: "Incluído",
  "Not included": "Não incluído",
  "Data: create, update, delete, filters, segments, actions, CSV export":
    "Dados: criar, editar, excluir, filtros, segmentos, ações, exportação em CSV",
  "Dashboards and charts, model settings, collaboration":
    "Dashboards e gráficos, configurações dos modelos, colaboração",
  "Unlimited users": "Usuários ilimitados",
  "Custom roles (per-model permissions)": "Funções personalizadas (permissões por modelo)",
  "AI agents: MCP server, agent keys, human approvals, agent logs":
    "Agentes de IA: servidor MCP, chaves de agente, aprovações humanas, logs dos agentes",
  "IP restriction: the admin only answers to the addresses you list":
    "Restrição por IP: o admin só responde aos endereços que você listar",
  "Single sign-on: Google, Microsoft, Okta, GitHub, OpenID Connect":
    "Login único: Google, Microsoft, Okta, GitHub, OpenID Connect",

  // License key form, upgrade notice and dialog
  "Buy a license": "Comprar uma licença",
  "The license has been activated": "A licença foi ativada",
  Activate: "Ativar",
  "{feature} is a Pro feature": "{feature}: um recurso Pro",
  "This is a Pro feature": "Este é um recurso Pro",
  "This needs a Pro license.": "Isto exige uma licença Pro.",
  "The license is a one-time purchase, verified offline.": "A licença é uma compra única, verificada offline.",
  "Already have a key? Paste it here": "Já tem uma chave? Cole-a aqui",
  "Ask an admin to activate a license in Settings › License.":
    "Peça a um admin para ativar uma licença em Configurações › Licença.",
  "One-time purchase, no subscription. Paste your license key to unlock it":
    "Compra única, sem assinatura. Cole sua chave de licença para desbloquear",
  "Custom roles": "Funções personalizadas",
  "Decide what each member can see and do: sections, models, operations, and the fields, actions and segments they can use.":
    "Decida o que cada membro pode ver e fazer: seções, modelos, operações, além dos campos, ações e segmentos que ele pode usar.",
  "Single sign-on": "Login único",
  "Let your team sign in with Google, Microsoft, Okta, GitHub or any OpenID Connect provider.":
    "Deixe sua equipe entrar com Google, Microsoft, Okta, GitHub ou qualquer provedor OpenID Connect.",
  "IP restriction": "Restrição por IP",
  "Restrict the admin panel to the IP addresses you list, such as your office or your VPN.":
    "Restrinja o painel de administração aos endereços IP que você listar, como seu escritório ou sua VPN.",
  "An MCP server for your AI agents: scoped agent keys, human approval before an action runs, and a log of everything they did.":
    "Um servidor MCP para seus agentes de IA: chaves de agente com acesso limitado, aprovação humana antes da execução de uma ação e um log de tudo o que eles fizeram.",
  "This key is not valid. Check that you pasted it entirely.":
    "Esta chave não é válida. Verifique se você a colou por inteiro.",
  "This does not look like a license key. Check that you pasted it entirely.":
    "Isto não parece uma chave de licença. Verifique se você a colou por inteiro.",
  "This license key is not valid.": "Esta chave de licença não é válida.",
};
