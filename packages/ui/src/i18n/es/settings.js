// Settings and license screens (src/settings, src/license)
export default {
  // Layout and routes

  // General
  "Name and logo of this admin panel, visible by all its users. They are the {name} and {logo} options of your server: change them in your code and deploy, they are the same in every environment.":
    "Nombre y logo de este panel de administración, visibles para todos sus usuarios. Son las opciones {name} y {logo} de tu servidor: cámbialas en tu código y despliega, son las mismas en todos los entornos.",
  Name: "Nombre",
  "Shown in the sidebar, the login page and the browser tab.":
    "Se muestra en la barra lateral, en la página de inicio de sesión y en la pestaña del navegador.",
  Logo: "Logo",
  "Shown next to the name.": "Se muestra junto al nombre.",
  "No logo: the first letter of the name is shown.": "Sin logo: se muestra la primera letra del nombre.",
  Installation: "Instalación",
  "Everything is stored in your own database. Nothing leaves your server.":
    "Todo se almacena en tu propia base de datos. Nada sale de tu servidor.",
  Database: "Base de datos",
  Package: "Paquete",

  // Users
  "People who can open {app}. The list is the {option} option of your server: change it in your code and deploy, it is the same in every environment.":
    "Las personas que pueden abrir {app}. La lista es la opción {option} de tu servidor: cámbiala en tu código y despliega, es la misma en todos los entornos.",
  "People who can open {app}. They sign in through your application, which also gives them their role. They appear here the first time they come.":
    "Las personas que pueden abrir {app}. Inician sesión a través de tu aplicación, que también les asigna su rol. Aparecen aquí en su primera visita.",
  Role: "Rol",
  "Sign-in": "Inicio de sesión",
  Status: "Estado",
  "Cannot sign in": "No puede iniciar sesión",
  Active: "Activo",
  "Email code": "Código por correo",
  You: "Tú",

  // Roles
  "A custom role defines what its users can see and do: sections, models and operations. Roles are the {option} option of your server, the same in every environment. Admins always have full access.":
    "Un rol personalizado define lo que sus usuarios pueden ver y hacer: secciones, modelos y operaciones. Los roles son la opción {option} de tu servidor, la misma en todos los entornos. Los administradores siempre tienen acceso completo.",
  "Without a custom role, a member sees all the data and dashboards, and has no access to the settings.":
    "Sin un rol personalizado, un miembro ve todos los datos y todos los tableros, y no tiene acceso a la configuración.",
  "The users of the roles below cannot sign in without the license.":
    "Los usuarios de los roles siguientes no pueden iniciar sesión sin la licencia.",
  "No custom role yet": "Aún no hay roles personalizados",
  "Members see all the data and dashboards. Declare a role in the “roles” option of your server to limit what some users can see and do, then give it to them in “users”.":
    "Los miembros ven todos los datos y todos los tableros. Declara un rol en la opción “roles” de tu servidor para limitar lo que algunos usuarios pueden ver y hacer, y asígnaselo en “users”.",
  "No section": "Ninguna sección",
  "Dashboards: all": "Tableros: todos",
  "Dashboards: none": "Tableros: ninguno",
  "Dashboards: none, except {list}": "Tableros: ninguno, excepto {list}",
  "Dashboards: all, without {list}": "Tableros: todos, excepto {list}",
  "This role gives access to no model.": "Este rol no da acceso a ningún modelo.",
  Model: "Modelo",
  Update: "Modificar",
  Segments: "Segmentos",

  // Scope of an operation
  "Operation settings": "Configuración de la operación",
  Scope: "Alcance",
  "Only some of them": "Solo algunos",
  "Nothing to select on this model.": "No hay nada que seleccionar en este modelo.",

  // AI agents
  "Let your AI agents work in this admin panel, under your control.":
    "Deja que tus agentes de IA trabajen en este panel de administración, bajo tu control.",
  "An MCP server mounted next to this admin panel: nothing to host, no data sent to a third party.":
    "Un servidor MCP montado junto a este panel de administración: nada que alojar, ningún dato enviado a terceros.",
  "Agent keys limited to some models, read only or not, revocable at once.":
    "Claves de agente limitadas a algunos modelos, de solo lectura o no, revocables al instante.",
  "Actions asked by an agent wait for the approval of a human.":
    "Las acciones solicitadas por un agente esperan la aprobación de una persona.",
  "A log of every call made by an agent.": "Un registro de cada llamada realizada por un agente.",
  "Agents connect to the MCP server of this admin panel with a key. They see what their key allows, and a human approves the actions they ask to run.":
    "Los agentes se conectan al servidor MCP de este panel de administración con una clave. Ven lo que su clave permite, y una persona aprueba las acciones que solicitan ejecutar.",
  Refresh: "Actualizar",
  "New agent key": "Nueva clave de agente",
  "The MCP server is not available on this installation.": "El servidor MCP no está disponible en esta instalación.",
  "MCP endpoint": "Endpoint MCP",
  "the MCP endpoint": "el endpoint MCP",
  Section: "Sección",
  "Agent keys": "Claves de agente",
  "Pending approvals": "Aprobaciones pendientes",
  "dddd, MMMM Do YYYY, HH:mm:ss": "dddd, D [de] MMMM [de] YYYY, HH:mm:ss",

  "No agent key yet": "Aún no hay claves de agente",
  "Create a key to connect an AI agent (Claude, Cursor, your own agent…) to this admin panel through its MCP server.":
    "Crea una clave para conectar un agente de IA (Claude, Cursor, tu propio agente…) a este panel de administración a través de su servidor MCP.",
  Access: "Acceso",
  "Last used": "Último uso",
  Expires: "Caducidad",
  "Created {when} by {name}": "Creada {when} por {name}",
  "Created {when}": "Creada {when}",
  "All the models": "Todos los modelos",
  "No model": "Ningún modelo",
  "Read and propose actions": "Leer y proponer acciones",
  "Read only": "Solo lectura",
  "Free queries": "Consultas libres",
  Never: "Nunca",
  Expired: "Caducada",
  "Actions for {name}": "Acciones para {name}",
  Revoke: "Revocar",
  "Revoke the agent key": "Revocar la clave de agente",
  "The agent using “{name}” loses its access at once. This cannot be undone.":
    "El agente que usa “{name}” pierde su acceso al instante. Esta acción no se puede deshacer.",
  "The agent key has been revoked": "Clave de agente revocada",

  "No pending request": "Ninguna solicitud pendiente",
  "When an agent asks to run an action, it waits here until someone approves or rejects it.":
    "Cuando un agente solicita ejecutar una acción, esta espera aquí hasta que alguien la apruebe o la rechace.",
  "Approvals are not available": "Las aprobaciones no están disponibles",
  "This installation has no agent store: agents can read the data but cannot ask to run actions.":
    "Esta instalación no tiene almacenamiento para los agentes: pueden leer los datos, pero no pueden solicitar ejecutar acciones.",
  "{agent} wants to run {action}": "{agent} solicita ejecutar {action}",
  "Unknown agent": "Agente desconocido",
  "Waiting for approval": "Pendiente de aprobación",
  "Your role does not allow you to run this action": "Tu rol no te permite ejecutar esta acción",
  Reject: "Rechazar",
  Approve: "Aprobar",
  "Reject the request": "Rechazar la solicitud",
  "“{action}” will not run. The agent is told so.": "“{action}” no se ejecutará. Se informa de ello al agente.",
  "Reason (optional)": "Motivo (opcional)",
  "Approve this action?": "¿Aprobar esta acción?",
  "“{action}” will run now on {count} item, on behalf of the agent “{agent}”.": [
    "“{action}” se ejecutará ahora en {count} elemento, en nombre del agente “{agent}”.",
    "“{action}” se ejecutará ahora en {count} elementos, en nombre del agente “{agent}”.",
  ],
  unknown: "desconocido",
  "Approve and run": "Aprobar y ejecutar",
  "The action has been approved but failed: {error}": "La acción se aprobó, pero falló: {error}",
  "unknown error": "error desconocido",
  "The action has been run": "Acción ejecutada",
  "The request has been rejected": "Solicitud rechazada",

  "No agent activity yet": "Aún no hay actividad de agentes",
  "Every call of an agent is logged here.": "Cada llamada de un agente se registra aquí.",
  When: "Fecha",
  Agent: "Agente",
  Tool: "Herramienta",
  Result: "Resultado",
  Duration: "Duración",
  Success: "Éxito",

  // Agent key modals
  "A key lets one AI agent reach this admin panel through its MCP server. Create one key per agent, so each can be revoked on its own.":
    "Una clave permite a un agente de IA acceder a este panel de administración a través de su servidor MCP. Crea una clave por agente, para poder revocar cada una por separado.",
  "Create the key": "Crear la clave",
  "Shown in the approvals and in the agent activity.": "Se muestra en las aprobaciones y en la actividad de los agentes.",
  "ex: Support assistant": "p. ej.: Asistente de soporte",
  Models: "Modelos",
  "The agent reads the data and can ask to run your actions: a human approves each action before it runs. It never edits a record itself.":
    "El agente lee los datos y puede solicitar ejecutar tus acciones: una persona aprueba cada acción antes de que se ejecute. Nunca modifica un elemento por sí mismo.",
  "The agent can only read the data.": "El agente solo puede leer los datos.",
  "The agent writes its own read-only queries (SQL, or an aggregation pipeline with MongoDB): joins and totals in one query. It can read every table and every column of your database, not only your models.":
    "El agente escribe sus propias consultas de solo lectura (SQL, o un pipeline de agregación con MongoDB): joins y totales en una sola consulta. Puede leer todas las tablas y todas las columnas de tu base de datos, no solo tus modelos.",
  "Allow free read-only queries": "Permitir consultas libres de solo lectura",
  Expiration: "Caducidad",
  "30 days": "30 días",
  "90 days": "90 días",
  "1 year": "1 año",
  "Add this to the MCP settings of your editor (ex: {path}).":
    "Añade esto a la configuración MCP de tu editor (p. ej.: {path}).",
  "Run this command in your terminal.": "Ejecuta este comando en tu terminal.",
  "Add this to {file} (it uses the {bridge} bridge).": "Añade esto a {file} (usa el puente {bridge}).",
  "Agent key created: {name}": "Clave de agente creada: {name}",
  "I have copied the token": "He copiado el token",
  "This token is shown {once}: only its hash is stored. Copy it now and keep it in a safe place.":
    "Este token se muestra {once}: solo se almacena su hash. Cópialo ahora y guárdalo en un lugar seguro.",
  "only once": "una sola vez",
  "Agent token": "Token del agente",
  "the agent token": "el token del agente",
  "Connect your agent": "Conectar tu agente",
  "MCP client": "Cliente MCP",
  "the configuration": "la configuración",

  // License
  "{brand} is free for small teams. The Pro license is a one-time purchase, verified on your server: no account, no call to a license server.":
    "{brand} es gratis para equipos pequeños. La licencia Pro es una compra única, verificada en tu servidor: sin cuenta, sin llamadas a un servidor de licencias.",
  "Current plan": "Plan actual",
  Free: "Gratuito",
  "The license key of this installation is not valid.": "La clave de licencia de esta instalación no es válida.",
  "Licensed to": "Licencia concedida a",
  Projects: "Proyectos",
  Unlimited: "Sin límite",
  Validity: "Validez",
  "Never expires, every version included": "No caduca nunca, todas las versiones incluidas",
  "Remove the key": "Quitar la clave",
  "Remove the license key": "Quitar la clave de licencia",
  "This admin panel goes back to the free plan: AI agents stop working and the users with a custom role cannot sign in anymore. If your server restricts the admin to some IP addresses, nobody can come in until a key is set in its options. Nothing is deleted, and you can paste the key again at any time.":
    "Este panel de administración vuelve al plan gratuito: los agentes de IA dejan de funcionar y los usuarios con un rol personalizado ya no pueden iniciar sesión. Si tu servidor restringe el panel a algunas direcciones IP, nadie puede entrar hasta que se defina una clave en sus opciones. No se elimina nada, y puedes volver a pegar la clave en cualquier momento.",
  "The license key has been removed": "Clave de licencia quitada",
  "Replace the key": "Reemplazar la clave",
  "License key": "Clave de licencia",
  "Paste the key you received by email. It can also be set in your code or with an environment variable.":
    "Pega la clave que recibiste por correo. También se puede definir en tu código o con una variable de entorno.",
  "What Pro unlocks": "Lo que Pro desbloquea",
  Feature: "Función",
  Included: "Incluido",
  "Not included": "No incluido",
  "Data: create, update, delete, filters, segments, actions, CSV export":
    "Datos: crear, modificar, eliminar, filtros, segmentos, acciones, exportación a CSV",
  "Dashboards and charts, model settings, collaboration":
    "Tableros y gráficos, configuración de los modelos, colaboración",
  "Unlimited users": "Usuarios ilimitados",
  "Custom roles (per-model permissions)": "Roles personalizados (permisos por modelo)",
  "AI agents: MCP server, agent keys, human approvals, agent logs":
    "Agentes de IA: servidor MCP, claves de agente, aprobaciones humanas, registros de los agentes",
  "IP restriction: the admin only answers to the addresses you list":
    "Restricción por IP: el panel solo responde a las direcciones que indiques",
  "Single sign-on: Google, Microsoft, Okta, GitHub, OpenID Connect":
    "Inicio de sesión único: Google, Microsoft, Okta, GitHub, OpenID Connect",

  // License key form, upgrade notice and dialog
  "Buy a license": "Comprar una licencia",
  "The license has been activated": "Licencia activada",
  Activate: "Activar",
  "{feature} is a Pro feature": "{feature}: una función Pro",
  "This is a Pro feature": "Esta es una función Pro",
  "This needs a Pro license.": "Esto requiere una licencia Pro.",
  "The license is a one-time purchase, verified offline.": "La licencia es una compra única, verificada sin conexión.",
  "Already have a key? Paste it here": "¿Ya tienes una clave? Pégala aquí",
  "Ask an admin to activate a license in Settings › License.":
    "Pide a un administrador que active una licencia en Configuración › Licencia.",
  "One-time purchase, no subscription. Paste your license key to unlock it":
    "Compra única, sin suscripción. Pega tu clave de licencia para desbloquearla",
  "Custom roles": "Roles personalizados",
  "Decide what each member can see and do: sections, models, operations, and the fields, actions and segments they can use.":
    "Decide lo que cada miembro puede ver y hacer: secciones, modelos, operaciones, y los campos, acciones y segmentos que puede usar.",
  "Single sign-on": "Inicio de sesión único",
  "Let your team sign in with Google, Microsoft, Okta, GitHub or any OpenID Connect provider.":
    "Deja que tu equipo inicie sesión con Google, Microsoft, Okta, GitHub o cualquier proveedor OpenID Connect.",
  "IP restriction": "Restricción por IP",
  "Restrict the admin panel to the IP addresses you list, such as your office or your VPN.":
    "Restringe el panel de administración a las direcciones IP que indiques, como tu oficina o tu VPN.",
  "An MCP server for your AI agents: scoped agent keys, human approval before an action runs, and a log of everything they did.":
    "Un servidor MCP para tus agentes de IA: claves de agente de acceso limitado, aprobación humana antes de ejecutar una acción y un registro de todo lo que hicieron.",
  "This key is not valid. Check that you pasted it entirely.":
    "Esta clave no es válida. Comprueba que la hayas pegado completa.",
  "This does not look like a license key. Check that you pasted it entirely.":
    "Esto no parece una clave de licencia. Comprueba que la hayas pegado completa.",
  "This license key is not valid.": "Esta clave de licencia no es válida.",
};
