// Messages of the server (packages/backdesk/src), shown as they come: utils.getErrorMessage translates
// the ones written here, the others stay in English (a message that names a field or a status, an
// error of the database). Only what a user of the panel can meet is here, not the answers meant for
// a developer or an agent.
export default {
  "Invalid request": "Requisição inválida",
  "Not authorized": "Você não tem acesso a esta ação",
  "Not authenticated": "Sua sessão foi encerrada",
  "Not found": "Não encontrado",
  "Item not found": "Item não encontrado",
  "Request not found": "Solicitação não encontrada",
  "This request has already been decided": "Esta solicitação já foi tratada",
  "No item selected": "Nenhum item selecionado",
  "An error occured": "Ocorreu um erro",
  "Request too large": "A requisição é grande demais",
  "Your IP address is not allowed": "Seu endereço IP não é permitido",

  // Sign-in and confirmation
  "Email and password are required": "O endereço de e-mail e a senha são obrigatórios",
  "An email is required": "Um endereço de e-mail é obrigatório",
  "Wrong email or password": "Endereço de e-mail ou senha incorretos",
  "Wrong or expired code": "Código incorreto ou expirado",
  "Wrong password or code": "Senha ou código incorretos",
  "Too many attempts, please retry in 15 minutes": "Muitas tentativas. Tente novamente em 15 minutos",
  "Your account has no password nor sign-in code to confirm who you are":
    "Sua conta não tem senha nem código de login para confirmar sua identidade",
  "This field cannot be revealed": "Este campo não pode ser revelado",

  // Records
  "An error occured when saving the item": "Ocorreu um erro ao salvar o item",
  "Unable to update the model": "Não foi possível editar o item",
  "An error occured when deleting the items": "Ocorreu um erro ao excluir os itens",
  "Unable to delete the model items": "Não foi possível excluir os itens",
  "Invalid filters": "Filtros inválidos",
  "Too many filters": "Filtros demais",
  "Too many levels of filters": "Níveis de filtros demais",
  "Invalid segment": "Segmento inválido",
  "Invalid action": "Ação inválida",
  "Invalid model": "Modelo inválido",

  // Dashboards
  "Unknown chart": "Gráfico desconhecido",
  "The query of this chart failed (see the logs of the server)":
    "A consulta deste gráfico falhou (veja os logs do servidor)",

  // Collaboration
  "Unable to save the activity": "Não foi possível salvar a atividade",
  "You can only delete your own conversations": "Você só pode excluir as suas próprias conversas",
  "You can only delete your own comments": "Você só pode excluir os seus próprios comentários",

  // Account, settings and agents
  "Unknown language": "Idioma desconhecido",
  "The image must be a data:image/… URL or an https:// URL, 100 KB at most":
    "A imagem deve ser uma URL data:image/… ou https://, de no máximo 100 KB",
  "This license key is not valid": "Esta chave de licença não é válida",
  "The agent needs a name": "O agente precisa de um nome",
  "Agent key not found": "Chave de agente não encontrada",
  "Invalid expiration": "Expiração inválida",
  "Choose at least one model (or \"*\")": "Escolha pelo menos um modelo (ou \"*\")",
  "Free queries need a key with access to every model":
    "As consultas livres exigem uma chave com acesso a todos os modelos",
  "Unable to list agent requests": "Não foi possível listar as solicitações dos agentes",
  "Unable to list agent logs": "Não foi possível listar os logs dos agentes",
};
