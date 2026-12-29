// Shell of the app, sign-in pages, shared components and helpers
// (src/App.jsx, src/shell, src/auth, src/feedback, src/layout, src/ui, src/helpers)
export default {
  // Screens shown instead of the app (src/App.jsx, src/shell/AppShell.jsx)
  "Add your first user": "Añade tu primer usuario",
  "{name} is mounted, but nobody can sign in yet. Declare who has access in the options, then restart your server:":
    "{name} ya está en marcha, pero nadie puede iniciar sesión todavía. Declara quién tiene acceso en las opciones y reinicia tu servidor:",
  "You can also plug your own login with the {auth} option.":
    "También puedes conectar tu propio inicio de sesión con la opción {auth}.",
  "Sign in to your application first": "Inicia sesión primero en tu aplicación",
  "Sign in": "Iniciar sesión",
  "{name} uses the session of your application. Sign in there with an account allowed to open this admin panel.":
    "{name} usa la sesión de tu aplicación. Inicia sesión allí con una cuenta autorizada a abrir este panel de administración.",
  "{name} uses the session of your application. Sign in there with an account allowed to open this admin panel, then reload this page.":
    "{name} usa la sesión de tu aplicación. Inicia sesión allí con una cuenta autorizada a abrir este panel de administración y vuelve a cargar esta página.",
  "A Pro license is needed": "Se necesita una licencia Pro",
  "Your account has a custom role, and custom roles need a Pro license. Ask an admin of {name} to add a license key.":
    "Tu cuenta tiene un rol personalizado, y los roles personalizados requieren una licencia Pro. Pide a un administrador de {name} que añada una clave de licencia.",
  "This admin panel is restricted to some IP addresses ({authorizedIps} option), which needs a Pro license. Until one is set, nobody can come in.":
    "Este panel de administración está restringido a algunas direcciones IP (opción {authorizedIps}), lo que requiere una licencia Pro. Mientras no se defina una, nadie puede entrar.",
  "Set the key with the {license} option of the server or the {variable} environment variable, or remove {authorizedIps}.":
    "Define la clave con la opción {license} del servidor o la variable de entorno {variable}, o quita {authorizedIps}.",
  "The admin panel could not be loaded": "No se pudo cargar el panel de administración",
  "Close menu": "Cerrar el menú",
  "Open menu": "Abrir el menú",
  "Nothing to show yet": "Aún no hay nada que mostrar",
  "Your role does not give access to any section of this admin panel. Ask an admin to change it.":
    "Tu rol no da acceso a ninguna sección de este panel de administración. Pide a un administrador que lo cambie.",
  "Unable to reach the server": "No se puede conectar con el servidor",

  // Sidebar (src/shell/Sidebar.jsx)
  Updates: "Novedades",
  "All activities": "Todas las actividades",
  "Data operations": "Operaciones sobre los datos",
  Discussions: "Conversaciones",
  Mentions: "Menciones",
  "Log out": "Cerrar sesión",
  "Pro license of {email}": "Licencia Pro de {email}",
  "Licensed to {email}": "Licencia concedida a {email}",
  "Back to app": "Volver a la aplicación",
  "My account": "Mi cuenta",
  Main: "Principal",
  "Search or jump to…": "Buscar o ir a…",

  // Command palette (src/shell/CommandPalette.jsx, src/ui/command.jsx)
  "Command palette": "Paleta de comandos",
  "Search or type a command…": "Busca o escribe un comando…",
  "No results for “{query}”": "Sin resultados para “{query}”",
  "Search in": "Buscar en",
  "Search “{query}” in {name}": "Buscar “{query}” en {name}",
  "Settings › {page}": "Configuración › {page}",
  "See the users": "Ver los usuarios",
  "Use the system theme": "Usar el tema del sistema",
  "Switch to the dark theme": "Cambiar al tema oscuro",
  "Switch to the light theme": "Cambiar al tema claro",
  navigate: "navegar",
  open: "abrir",

  // Theme (src/ui/theme.jsx)
  Theme: "Tema",
  System: "Sistema",
  Light: "Claro",
  Dark: "Oscuro",

  // Sign-in (src/auth)
  "Powered by {name}": "Con tecnología de {name}",
  Login: "Inicio de sesión",
  "Log in to {name}": "Iniciar sesión en {name}",
  "you@company.com": "tu@empresa.com",
  "Log in": "Iniciar sesión",
  "Continue with {name}": "Continuar con {name}",
  "Enter your code": "Introduce tu código",
  "If {email} can sign in with a code, we just sent it. It is valid for 10 minutes.":
    "Si {email} puede iniciar sesión con un código, acabamos de enviarlo. Es válido durante 10 minutos.",
  "6-digit code": "Código de 6 dígitos",
  "Use another email": "Usar otro correo electrónico",
  "Send a new code": "Enviar un código nuevo",
  "We send you a code by email, no password needed.": "Te enviamos un código por correo, sin necesidad de contraseña.",
  "Use a password instead": "Usar una contraseña en su lugar",
  "Email me a code instead": "Recibir un código por correo en su lugar",
  "This account is not allowed to open this admin panel. Ask an admin to add your email address.":
    "Esta cuenta no está autorizada a abrir este panel de administración. Pide a un administrador que añada tu correo electrónico.",
  "Your identity provider has not verified your email address.":
    "Tu proveedor de identidad no ha verificado tu correo electrónico.",
  "Your identity provider did not share an email address.":
    "Tu proveedor de identidad no ha compartido ningún correo electrónico.",
  "Sign in with an account of your organization.": "Inicia sesión con una cuenta de tu organización.",
  "This sign-in has expired. Try again.": "Este inicio de sesión ha caducado. Inténtalo de nuevo.",
  "The answer of your identity provider could not be verified. Try again.":
    "No se pudo verificar la respuesta de tu proveedor de identidad. Inténtalo de nuevo.",
  "The sign-in was cancelled.": "Se canceló el inicio de sesión.",
  "Your identity provider could not be reached. Try again in a moment.":
    "No se pudo conectar con tu proveedor de identidad. Inténtalo de nuevo en un momento.",
  "This account needs a Pro license on this admin panel. Ask an admin.":
    "Esta cuenta requiere una licencia Pro en este panel de administración. Consulta a un administrador.",
  "This way of signing in is not available.": "Esta forma de iniciar sesión no está disponible.",
  "Single sign-on is not set up correctly on the server.":
    "El inicio de sesión único (SSO) no está configurado correctamente en el servidor.",

  // Shared components (src/feedback, src/layout, src/ui)
  Breadcrumb: "Ruta de navegación",
  Dismiss: "Cerrar",
  "Select...": "Seleccionar...",
  "No options": "Sin opciones",
  "Loading...": "Cargando...",
  "Create \"{value}\"": "Crear “{value}”",

  // Helpers (src/helpers)
  "Copied to the clipboard": "Copiado al portapapeles",
  "The text could not be copied": "No se pudo copiar el texto",
  "Please confirm": "Confirmación",
  "Are you sure?": "¿Confirmas esta acción?",
  Confirm: "Confirmar",
  "Your request has been successfully processed": "Tu solicitud se ha procesado correctamente",
  "You are not authorized to execute this action": "No tienes permiso para ejecutar esta acción",
};
