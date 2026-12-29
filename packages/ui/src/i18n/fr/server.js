// Messages of the server (packages/backdesk/src), shown as they come: utils.getErrorMessage translates
// the ones written here, the others stay in English (a message that names a field or a status, an
// error of the database). Only what a user of the panel can meet is here, not the answers meant for
// a developer or an agent.
export default {
  "Invalid request": "Requête invalide",
  "Not authorized": "Vous n'avez pas accès à cette action",
  "Not authenticated": "Vous n'êtes plus connecté",
  "Not found": "Introuvable",
  "Item not found": "Élément introuvable",
  "Request not found": "Demande introuvable",
  "This request has already been decided": "Cette demande a déjà été traitée",
  "No item selected": "Aucun élément sélectionné",
  "An error occured": "Une erreur est survenue",
  "Request too large": "La requête est trop volumineuse",
  "Your IP address is not allowed": "Votre adresse IP n'est pas autorisée",

  // Sign-in and confirmation
  "Email and password are required": "L'adresse email et le mot de passe sont requis",
  "An email is required": "Une adresse email est requise",
  "Wrong email or password": "Adresse email ou mot de passe incorrect",
  "Wrong or expired code": "Code incorrect ou expiré",
  "Wrong password or code": "Mot de passe ou code incorrect",
  "Too many attempts, please retry in 15 minutes": "Trop de tentatives, réessayez dans 15 minutes",
  "Your account has no password nor sign-in code to confirm who you are":
    "Votre compte n'a ni mot de passe ni code de connexion pour confirmer votre identité",
  "This field cannot be revealed": "Ce champ ne peut pas être affiché",

  // Records
  "An error occured when saving the item": "Une erreur est survenue lors de l'enregistrement de l'élément",
  "Unable to update the model": "Impossible de modifier l'élément",
  "An error occured when deleting the items": "Une erreur est survenue lors de la suppression des éléments",
  "Unable to delete the model items": "Impossible de supprimer les éléments",
  "Invalid filters": "Filtres invalides",
  "Too many filters": "Trop de filtres",
  "Too many levels of filters": "Trop de niveaux de filtres",
  "Invalid segment": "Segment invalide",
  "Invalid action": "Action invalide",
  "Invalid model": "Modèle invalide",

  // Dashboards
  "Unknown chart": "Graphique inconnu",
  "The query of this chart failed (see the logs of the server)":
    "La requête de ce graphique a échoué (voir les journaux du serveur)",

  // Collaboration
  "Unable to save the activity": "Impossible d'enregistrer l'activité",
  "You can only delete your own conversations": "Vous ne pouvez supprimer que vos propres conversations",
  "You can only delete your own comments": "Vous ne pouvez supprimer que vos propres commentaires",

  // Account, settings and agents
  "Unknown language": "Langue inconnue",
  "The image must be a data:image/… URL or an https:// URL, 100 KB at most":
    "L'image doit être une URL data:image/… ou https://, de 100 Ko au plus",
  "This license key is not valid": "Cette clé de licence n'est pas valide",
  "The agent needs a name": "L'agent doit avoir un nom",
  "Agent key not found": "Clé d'agent introuvable",
  "Invalid expiration": "Expiration invalide",
  "Choose at least one model (or \"*\")": "Choisissez au moins un modèle (ou \"*\")",
  "Free queries need a key with access to every model":
    "Les requêtes libres demandent une clé ayant accès à tous les modèles",
  "Unable to list agent requests": "Impossible de lister les demandes des agents",
  "Unable to list agent logs": "Impossible de lister les journaux des agents",
};
