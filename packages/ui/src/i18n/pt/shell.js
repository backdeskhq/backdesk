// Shell of the app, sign-in pages, shared components and helpers
// (src/App.jsx, src/shell, src/auth, src/feedback, src/layout, src/ui, src/helpers)
export default {
  // Screens shown instead of the app (src/App.jsx, src/shell/AppShell.jsx)
  "Add your first user": "Adicione seu primeiro usuário",
  "{name} is mounted, but nobody can sign in yet. Declare who has access in the options, then restart your server:":
    "{name} está instalado, mas ninguém pode entrar ainda. Declare quem tem acesso nas opções e reinicie seu servidor:",
  "You can also plug your own login with the {auth} option.":
    "Você também pode usar seu próprio login com a opção {auth}.",
  "Sign in to your application first": "Entre primeiro no seu aplicativo",
  "Sign in": "Entrar",
  "{name} uses the session of your application. Sign in there with an account allowed to open this admin panel.":
    "{name} usa a sessão do seu aplicativo. Entre nele com uma conta autorizada a abrir este painel de administração.",
  "{name} uses the session of your application. Sign in there with an account allowed to open this admin panel, then reload this page.":
    "{name} usa a sessão do seu aplicativo. Entre nele com uma conta autorizada a abrir este painel de administração e recarregue esta página.",
  "A Pro license is needed": "É necessária uma licença Pro",
  "Your account has a custom role, and custom roles need a Pro license. Ask an admin of {name} to add a license key.":
    "Sua conta tem uma função personalizada, e as funções personalizadas exigem uma licença Pro. Peça a um admin de {name} para adicionar uma chave de licença.",
  "This admin panel is restricted to some IP addresses ({authorizedIps} option), which needs a Pro license. Until one is set, nobody can come in.":
    "Este painel de administração é restrito a alguns endereços IP (opção {authorizedIps}), o que exige uma licença Pro. Enquanto nenhuma for definida, ninguém pode entrar.",
  "Set the key with the {license} option of the server or the {variable} environment variable, or remove {authorizedIps}.":
    "Defina a chave com a opção {license} do servidor ou a variável de ambiente {variable}, ou remova {authorizedIps}.",
  "The admin panel could not be loaded": "Não foi possível carregar o painel de administração",
  "Close menu": "Fechar o menu",
  "Open menu": "Abrir o menu",
  "Nothing to show yet": "Nada para mostrar ainda",
  "Your role does not give access to any section of this admin panel. Ask an admin to change it.":
    "Sua função não dá acesso a nenhuma seção deste painel de administração. Peça a um admin para alterá-la.",
  "Unable to reach the server": "Não foi possível acessar o servidor",

  // Sidebar (src/shell/Sidebar.jsx)
  Updates: "Novidades",
  "All activities": "Todas as atividades",
  "Data operations": "Operações nos dados",
  Discussions: "Discussões",
  Mentions: "Menções",
  "Log out": "Sair",
  "Pro license of {email}": "Licença Pro de {email}",
  "Licensed to {email}": "Licenciado para {email}",
  "Back to app": "Voltar ao aplicativo",
  "My account": "Minha conta",
  Main: "Principal",
  "Search or jump to…": "Pesquisar…",

  // Command palette (src/shell/CommandPalette.jsx, src/ui/command.jsx)
  "Command palette": "Paleta de comandos",
  "Search or type a command…": "Pesquise ou digite um comando…",
  "No results for “{query}”": "Nenhum resultado para “{query}”",
  "Search in": "Pesquisar em",
  "Search “{query}” in {name}": "Pesquisar “{query}” em {name}",
  "Settings › {page}": "Configurações › {page}",
  "See the users": "Ver os usuários",
  "Use the system theme": "Usar o tema do sistema",
  "Switch to the dark theme": "Mudar para o tema escuro",
  "Switch to the light theme": "Mudar para o tema claro",
  navigate: "navegar",
  open: "abrir",

  // Theme (src/ui/theme.jsx)
  Theme: "Tema",
  System: "Sistema",
  Light: "Claro",
  Dark: "Escuro",

  // Sign-in (src/auth)
  "Powered by {name}": "Desenvolvido com {name}",
  Login: "Login",
  "Log in to {name}": "Entrar em {name}",
  "you@company.com": "voce@empresa.com",
  "Log in": "Entrar",
  "Continue with {name}": "Continuar com {name}",
  "Enter your code": "Digite seu código",
  "If {email} can sign in with a code, we just sent it. It is valid for 10 minutes.":
    "Se {email} pode entrar com um código, acabamos de enviá-lo. Ele é válido por 10 minutos.",
  "6-digit code": "Código de 6 dígitos",
  "Use another email": "Usar outro endereço de e-mail",
  "Send a new code": "Enviar um novo código",
  "We send you a code by email, no password needed.": "Enviamos um código por e-mail, sem precisar de senha.",
  "Use a password instead": "Usar uma senha",
  "Email me a code instead": "Receber um código por e-mail",
  "This account is not allowed to open this admin panel. Ask an admin to add your email address.":
    "Esta conta não tem permissão para abrir este painel de administração. Peça a um admin para adicionar seu endereço de e-mail.",
  "Your identity provider has not verified your email address.":
    "Seu provedor de identidade não verificou seu endereço de e-mail.",
  "Your identity provider did not share an email address.":
    "Seu provedor de identidade não informou um endereço de e-mail.",
  "Sign in with an account of your organization.": "Entre com uma conta da sua organização.",
  "This sign-in has expired. Try again.": "Este login expirou. Tente novamente.",
  "The answer of your identity provider could not be verified. Try again.":
    "Não foi possível verificar a resposta do seu provedor de identidade. Tente novamente.",
  "The sign-in was cancelled.": "O login foi cancelado.",
  "Your identity provider could not be reached. Try again in a moment.":
    "Não foi possível acessar seu provedor de identidade. Tente novamente em instantes.",
  "This account needs a Pro license on this admin panel. Ask an admin.":
    "Esta conta exige uma licença Pro neste painel de administração. Fale com um admin.",
  "This way of signing in is not available.": "Esta forma de login não está disponível.",
  "Single sign-on is not set up correctly on the server.":
    "O login único (SSO) não está configurado corretamente no servidor.",

  // Shared components (src/feedback, src/layout, src/ui)
  Breadcrumb: "Trilha de navegação",
  Dismiss: "Fechar",
  "Select...": "Selecionar...",
  "No options": "Nenhuma opção",
  "Loading...": "Carregando...",
  "Create \"{value}\"": "Criar “{value}”",

  // Helpers (src/helpers)
  "Copied to the clipboard": "Copiado para a área de transferência",
  "The text could not be copied": "Não foi possível copiar o texto",
  "Please confirm": "Confirmação",
  "Are you sure?": "Tem certeza?",
  Confirm: "Confirmar",
  "Your request has been successfully processed": "Sua solicitação foi processada",
  "You are not authorized to execute this action": "Você não tem permissão para executar esta ação",
};
