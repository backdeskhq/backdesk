// Messages of the server (packages/backdesk/src), shown as they come: utils.getErrorMessage translates
// the ones written here, the others stay in English (a message that names a field or a status, an
// error of the database). Only what a user of the panel can meet is here, not the answers meant for
// a developer or an agent.
export default {
  "Invalid request": "Solicitud no válida",
  "Not authorized": "No tienes acceso a esta acción",
  "Not authenticated": "No has iniciado sesión",
  "Not found": "No encontrado",
  "Item not found": "Elemento no encontrado",
  "Request not found": "Solicitud no encontrada",
  "This request has already been decided": "Esta solicitud ya fue tratada",
  "No item selected": "Ningún elemento seleccionado",
  "An error occured": "Se ha producido un error",
  "Request too large": "La solicitud es demasiado grande",
  "Your IP address is not allowed": "Tu dirección IP no está permitida",

  // Sign-in and confirmation
  "Email and password are required": "El correo electrónico y la contraseña son obligatorios",
  "An email is required": "El correo electrónico es obligatorio",
  "Wrong email or password": "Correo electrónico o contraseña incorrectos",
  "Wrong or expired code": "Código incorrecto o caducado",
  "Wrong password or code": "Contraseña o código incorrectos",
  "Too many attempts, please retry in 15 minutes": "Demasiados intentos. Inténtalo de nuevo en 15 minutos",
  "Your account has no password nor sign-in code to confirm who you are":
    "Tu cuenta no tiene contraseña ni código de inicio de sesión para confirmar tu identidad",
  "This field cannot be revealed": "Este campo no se puede revelar",

  // Records
  "An error occured when saving the item": "Se ha producido un error al guardar el elemento",
  "Unable to update the model": "No se puede modificar el elemento",
  "An error occured when deleting the items": "Se ha producido un error al eliminar los elementos",
  "Unable to delete the model items": "No se pueden eliminar los elementos",
  "Invalid filters": "Filtros no válidos",
  "Too many filters": "Demasiados filtros",
  "Too many levels of filters": "Demasiados niveles de filtros",
  "Invalid segment": "Segmento no válido",
  "Invalid action": "Acción no válida",
  "Invalid model": "Modelo no válido",

  // Dashboards
  "Unknown chart": "Gráfico desconocido",
  "The query of this chart failed (see the logs of the server)":
    "La consulta de este gráfico ha fallado (consulta los registros del servidor)",

  // Collaboration
  "Unable to save the activity": "No se puede guardar la actividad",
  "You can only delete your own conversations": "Solo puedes eliminar tus propias conversaciones",
  "You can only delete your own comments": "Solo puedes eliminar tus propios comentarios",

  // Account, settings and agents
  "Unknown language": "Idioma desconocido",
  "The image must be a data:image/… URL or an https:// URL, 100 KB at most":
    "La imagen debe ser una URL data:image/… o https://, de 100 KB como máximo",
  "This license key is not valid": "Esta clave de licencia no es válida",
  "The agent needs a name": "El agente debe tener un nombre",
  "Agent key not found": "Clave de agente no encontrada",
  "Invalid expiration": "Caducidad no válida",
  "Choose at least one model (or \"*\")": "Elige al menos un modelo (o \"*\")",
  "Free queries need a key with access to every model":
    "Las consultas libres requieren una clave con acceso a todos los modelos",
  "Unable to list agent requests": "No se pueden listar las solicitudes de los agentes",
  "Unable to list agent logs": "No se pueden listar los registros de los agentes",
};
