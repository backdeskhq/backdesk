// Settings and license screens (src/settings, src/license)
export default {
  // Layout and routes

  // General
  "Name and logo of this admin panel, visible by all its users. They are the {name} and {logo} options of your server: change them in your code and deploy, they are the same in every environment.":
    "Nom et logo de ce panneau d'administration, visibles par tous ses utilisateurs. Ce sont les options {name} et {logo} de votre serveur : modifiez-les dans votre code et déployez, elles sont les mêmes dans tous les environnements.",
  Name: "Nom",
  "Shown in the sidebar, the login page and the browser tab.":
    "Affiché dans la barre latérale, sur la page de connexion et dans l'onglet du navigateur.",
  Logo: "Logo",
  "Shown next to the name.": "Affiché à côté du nom.",
  "No logo: the first letter of the name is shown.": "Pas de logo : la première lettre du nom est affichée.",
  Installation: "Installation",
  "Everything is stored in your own database. Nothing leaves your server.":
    "Tout est stocké dans votre propre base de données. Rien ne quitte votre serveur.",
  Database: "Base de données",
  Package: "Paquet",

  // Users
  "People who can open {app}. The list is the {option} option of your server: change it in your code and deploy, it is the same in every environment.":
    "Les personnes qui peuvent ouvrir {app}. La liste est l'option {option} de votre serveur : modifiez-la dans votre code et déployez, elle est la même dans tous les environnements.",
  "People who can open {app}. They sign in through your application, which also gives them their role. They appear here the first time they come.":
    "Les personnes qui peuvent ouvrir {app}. Elles se connectent via votre application, qui leur attribue aussi leur rôle. Elles apparaissent ici à leur première visite.",
  Role: "Rôle",
  "Sign-in": "Connexion",
  Status: "Statut",
  "Cannot sign in": "Ne peut pas se connecter",
  Active: "Actif",
  "Email code": "Code par email",
  You: "Vous",

  // Roles
  "A custom role defines what its users can see and do: sections, models and operations. Roles are the {option} option of your server, the same in every environment. Admins always have full access.":
    "Un rôle personnalisé définit ce que ses utilisateurs peuvent voir et faire : sections, modèles et opérations. Les rôles sont l'option {option} de votre serveur, la même dans tous les environnements. Les admins ont toujours un accès complet.",
  "Without a custom role, a member sees all the data and dashboards, and has no access to the settings.":
    "Sans rôle personnalisé, un membre voit toutes les données et tous les tableaux de bord, et n'a pas accès aux réglages.",
  "The users of the roles below cannot sign in without the license.":
    "Les utilisateurs des rôles ci-dessous ne peuvent pas se connecter sans la licence.",
  "No custom role yet": "Aucun rôle personnalisé pour l'instant",
  "Members see all the data and dashboards. Declare a role in the “roles” option of your server to limit what some users can see and do, then give it to them in “users”.":
    "Les membres voient toutes les données et tous les tableaux de bord. Déclarez un rôle dans l'option « roles » de votre serveur pour limiter ce que certains utilisateurs peuvent voir et faire, puis attribuez-le-leur dans « users ».",
  "No section": "Aucune section",
  "Dashboards: all": "Tableaux de bord : tous",
  "Dashboards: none": "Tableaux de bord : aucun",
  "Dashboards: none, except {list}": "Tableaux de bord : aucun, sauf {list}",
  "Dashboards: all, without {list}": "Tableaux de bord : tous, sauf {list}",
  "This role gives access to no model.": "Ce rôle ne donne accès à aucun modèle.",
  Model: "Modèle",
  Update: "Modifier",
  Segments: "Segments",

  // Scope of an operation
  "Operation settings": "Réglages de l'opération",
  Scope: "Périmètre",
  "Only some of them": "Seulement certains",
  "Nothing to select on this model.": "Rien à sélectionner sur ce modèle.",

  // AI agents
  "Let your AI agents work in this admin panel, under your control.":
    "Laissez vos agents IA travailler dans ce panneau d'administration, sous votre contrôle.",
  "An MCP server mounted next to this admin panel: nothing to host, no data sent to a third party.":
    "Un serveur MCP monté à côté de ce panneau d'administration : rien à héberger, aucune donnée envoyée à un tiers.",
  "Agent keys limited to some models, read only or not, revocable at once.":
    "Des clés d'agent limitées à certains modèles, en lecture seule ou non, révocables immédiatement.",
  "Actions asked by an agent wait for the approval of a human.":
    "Les actions demandées par un agent attendent l'approbation d'un humain.",
  "A log of every call made by an agent.": "Un journal de chaque appel effectué par un agent.",
  "Agents connect to the MCP server of this admin panel with a key. They see what their key allows, and a human approves the actions they ask to run.":
    "Les agents se connectent au serveur MCP de ce panneau d'administration avec une clé. Ils voient ce que leur clé autorise, et un humain approuve les actions qu'ils demandent à exécuter.",
  Refresh: "Actualiser",
  "New agent key": "Nouvelle clé d'agent",
  "The MCP server is not available on this installation.": "Le serveur MCP n'est pas disponible sur cette installation.",
  "MCP endpoint": "Point d'accès MCP",
  "the MCP endpoint": "le point d'accès MCP",
  Section: "Section",
  "Agent keys": "Clés d'agent",
  "Pending approvals": "Approbations en attente",
  "dddd, MMMM Do YYYY, HH:mm:ss": "dddd D MMMM YYYY, HH:mm:ss",

  "No agent key yet": "Aucune clé d'agent pour l'instant",
  "Create a key to connect an AI agent (Claude, Cursor, your own agent…) to this admin panel through its MCP server.":
    "Créez une clé pour connecter un agent IA (Claude, Cursor, votre propre agent…) à ce panneau d'administration via son serveur MCP.",
  Access: "Accès",
  "Last used": "Dernière utilisation",
  Expires: "Expiration",
  "Created {when} by {name}": "Créée {when} par {name}",
  "Created {when}": "Créée {when}",
  "All the models": "Tous les modèles",
  "No model": "Aucun modèle",
  "Read and propose actions": "Lire et proposer des actions",
  "Read only": "Lecture seule",
  "Free queries": "Requêtes libres",
  Never: "Jamais",
  Expired: "Expirée",
  "Actions for {name}": "Actions pour {name}",
  Revoke: "Révoquer",
  "Revoke the agent key": "Révoquer la clé d'agent",
  "The agent using “{name}” loses its access at once. This cannot be undone.":
    "L'agent qui utilise « {name} » perd son accès immédiatement. Cette action est irréversible.",
  "The agent key has been revoked": "La clé d'agent a été révoquée",

  "No pending request": "Aucune demande en attente",
  "When an agent asks to run an action, it waits here until someone approves or rejects it.":
    "Quand un agent demande à exécuter une action, elle attend ici jusqu'à ce que quelqu'un l'approuve ou la refuse.",
  "Approvals are not available": "Les approbations ne sont pas disponibles",
  "This installation has no agent store: agents can read the data but cannot ask to run actions.":
    "Cette installation n'a pas de stockage pour les agents : ils peuvent lire les données mais ne peuvent pas demander à exécuter des actions.",
  "{agent} wants to run {action}": "{agent} demande à exécuter {action}",
  "Unknown agent": "Agent inconnu",
  "Waiting for approval": "En attente d'approbation",
  "Your role does not allow you to run this action": "Votre rôle ne vous permet pas d'exécuter cette action",
  Reject: "Refuser",
  Approve: "Approuver",
  "Reject the request": "Refuser la demande",
  "“{action}” will not run. The agent is told so.": "« {action} » ne sera pas exécutée. L'agent en est informé.",
  "Reason (optional)": "Motif (facultatif)",
  "Approve this action?": "Approuver cette action ?",
  "“{action}” will run now on {count} item, on behalf of the agent “{agent}”.": [
    "« {action} » va être exécutée maintenant sur {count} élément, pour le compte de l'agent « {agent} ».",
    "« {action} » va être exécutée maintenant sur {count} éléments, pour le compte de l'agent « {agent} ».",
  ],
  unknown: "inconnu",
  "Approve and run": "Approuver et exécuter",
  "The action has been approved but failed: {error}": "L'action a été approuvée mais a échoué : {error}",
  "unknown error": "erreur inconnue",
  "The action has been run": "L'action a été exécutée",
  "The request has been rejected": "La demande a été refusée",

  "No agent activity yet": "Aucune activité d'agent pour l'instant",
  "Every call of an agent is logged here.": "Chaque appel d'un agent est consigné ici.",
  When: "Date",
  Agent: "Agent",
  Tool: "Outil",
  Result: "Résultat",
  Duration: "Durée",
  Success: "Succès",

  // Agent key modals
  "A key lets one AI agent reach this admin panel through its MCP server. Create one key per agent, so each can be revoked on its own.":
    "Une clé permet à un agent IA d'accéder à ce panneau d'administration via son serveur MCP. Créez une clé par agent, pour pouvoir révoquer chacune séparément.",
  "Create the key": "Créer la clé",
  "Shown in the approvals and in the agent activity.": "Affiché dans les approbations et dans l'activité des agents.",
  "ex: Support assistant": "ex. : Assistant du support",
  Models: "Modèles",
  "The agent reads the data and can ask to run your actions: a human approves each action before it runs. It never edits a record itself.":
    "L'agent lit les données et peut demander à exécuter vos actions : un humain approuve chaque action avant son exécution. Il ne modifie jamais un élément lui-même.",
  "The agent can only read the data.": "L'agent peut seulement lire les données.",
  "The agent writes its own read-only queries (SQL, or an aggregation pipeline with MongoDB): joins and totals in one query. It can read every table and every column of your database, not only your models.":
    "L'agent écrit ses propres requêtes en lecture seule (SQL, ou un pipeline d'agrégation avec MongoDB) : jointures et totaux en une seule requête. Il peut lire toutes les tables et toutes les colonnes de votre base de données, pas seulement vos modèles.",
  "Allow free read-only queries": "Autoriser les requêtes libres en lecture seule",
  Expiration: "Expiration",
  "30 days": "30 jours",
  "90 days": "90 jours",
  "1 year": "1 an",
  "Add this to the MCP settings of your editor (ex: {path}).":
    "Ajoutez ceci aux réglages MCP de votre éditeur (ex. : {path}).",
  "Run this command in your terminal.": "Lancez cette commande dans votre terminal.",
  "Add this to {file} (it uses the {bridge} bridge).": "Ajoutez ceci à {file} (il utilise la passerelle {bridge}).",
  "Agent key created: {name}": "Clé d'agent créée : {name}",
  "I have copied the token": "J'ai copié le jeton",
  "This token is shown {once}: only its hash is stored. Copy it now and keep it in a safe place.":
    "Ce jeton est affiché {once} : seule son empreinte est stockée. Copiez-le maintenant et conservez-le en lieu sûr.",
  "only once": "une seule fois",
  "Agent token": "Jeton de l'agent",
  "the agent token": "le jeton de l'agent",
  "Connect your agent": "Connecter votre agent",
  "MCP client": "Client MCP",
  "the configuration": "la configuration",

  // License
  "{brand} is free for small teams. The Pro license is a one-time purchase, verified on your server: no account, no call to a license server.":
    "{brand} est gratuit pour les petites équipes. La licence Pro est un achat unique, vérifié sur votre serveur : pas de compte, pas d'appel à un serveur de licences.",
  "Current plan": "Offre actuelle",
  Free: "Gratuit",
  "The license key of this installation is not valid.": "La clé de licence de cette installation n'est pas valide.",
  "Licensed to": "Licence accordée à",
  Projects: "Projets",
  Unlimited: "Illimité",
  Validity: "Validité",
  "Never expires, every version included": "N'expire jamais, toutes les versions incluses",
  "Remove the key": "Retirer la clé",
  "Remove the license key": "Retirer la clé de licence",
  "This admin panel goes back to the free plan: AI agents stop working and the users with a custom role cannot sign in anymore. If your server restricts the admin to some IP addresses, nobody can come in until a key is set in its options. Nothing is deleted, and you can paste the key again at any time.":
    "Ce panneau d'administration revient à l'offre gratuite : les agents IA cessent de fonctionner et les utilisateurs ayant un rôle personnalisé ne peuvent plus se connecter. Si votre serveur limite l'admin à certaines adresses IP, personne ne peut entrer tant qu'une clé n'est pas définie dans ses options. Rien n'est supprimé, et vous pouvez coller la clé à nouveau à tout moment.",
  "The license key has been removed": "La clé de licence a été retirée",
  "Replace the key": "Remplacer la clé",
  "License key": "Clé de licence",
  "Paste the key you received by email. It can also be set in your code or with an environment variable.":
    "Collez la clé reçue par email. Elle peut aussi être définie dans votre code ou avec une variable d'environnement.",
  "What Pro unlocks": "Ce que Pro débloque",
  Feature: "Fonctionnalité",
  Included: "Inclus",
  "Not included": "Non inclus",
  "Data: create, update, delete, filters, segments, actions, CSV export":
    "Données : créer, modifier, supprimer, filtres, segments, actions, export CSV",
  "Dashboards and charts, model settings, collaboration":
    "Tableaux de bord et graphiques, réglages des modèles, collaboration",
  "Unlimited users": "Utilisateurs illimités",
  "Custom roles (per-model permissions)": "Rôles personnalisés (permissions par modèle)",
  "AI agents: MCP server, agent keys, human approvals, agent logs":
    "Agents IA : serveur MCP, clés d'agent, approbations humaines, journaux des agents",
  "IP restriction: the admin only answers to the addresses you list":
    "Restriction par IP : l'admin ne répond qu'aux adresses que vous listez",
  "Single sign-on: Google, Microsoft, Okta, GitHub, OpenID Connect":
    "Authentification unique : Google, Microsoft, Okta, GitHub, OpenID Connect",

  // License key form, upgrade notice and dialog
  "Buy a license": "Acheter une licence",
  "The license has been activated": "La licence a été activée",
  Activate: "Activer",
  "{feature} is a Pro feature": "{feature} : une fonctionnalité Pro",
  "This is a Pro feature": "Ceci est une fonctionnalité Pro",
  "This needs a Pro license.": "Ceci nécessite une licence Pro.",
  "The license is a one-time purchase, verified offline.": "La licence est un achat unique, vérifié hors ligne.",
  "Already have a key? Paste it here": "Vous avez déjà une clé ? Collez-la ici",
  "Ask an admin to activate a license in Settings › License.":
    "Demandez à un admin d'activer une licence dans Réglages › Licence.",
  "One-time purchase, no subscription. Paste your license key to unlock it":
    "Achat unique, sans abonnement. Collez votre clé de licence pour la débloquer",
  "Custom roles": "Rôles personnalisés",
  "Decide what each member can see and do: sections, models, operations, and the fields, actions and segments they can use.":
    "Décidez de ce que chaque membre peut voir et faire : sections, modèles, opérations, ainsi que les champs, actions et segments qu'il peut utiliser.",
  "Single sign-on": "Authentification unique",
  "Let your team sign in with Google, Microsoft, Okta, GitHub or any OpenID Connect provider.":
    "Laissez votre équipe se connecter avec Google, Microsoft, Okta, GitHub ou tout fournisseur OpenID Connect.",
  "IP restriction": "Restriction par IP",
  "Restrict the admin panel to the IP addresses you list, such as your office or your VPN.":
    "Limitez le panneau d'administration aux adresses IP que vous listez, comme votre bureau ou votre VPN.",
  "An MCP server for your AI agents: scoped agent keys, human approval before an action runs, and a log of everything they did.":
    "Un serveur MCP pour vos agents IA : des clés d'agent à accès limité, une approbation humaine avant l'exécution d'une action, et un journal de tout ce qu'ils ont fait.",
  "This key is not valid. Check that you pasted it entirely.":
    "Cette clé n'est pas valide. Vérifiez que vous l'avez collée en entier.",
  "This does not look like a license key. Check that you pasted it entirely.":
    "Ceci ne ressemble pas à une clé de licence. Vérifiez que vous l'avez collée en entier.",
  "This license key is not valid.": "Cette clé de licence n'est pas valide.",
};
