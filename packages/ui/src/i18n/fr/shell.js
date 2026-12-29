// Shell of the app, sign-in pages, shared components and helpers
// (src/App.jsx, src/shell, src/auth, src/feedback, src/layout, src/ui, src/helpers)
export default {
  // Screens shown instead of the app (src/App.jsx, src/shell/AppShell.jsx)
  "Add your first user": "Ajoutez votre premier utilisateur",
  "{name} is mounted, but nobody can sign in yet. Declare who has access in the options, then restart your server:":
    "{name} est en place, mais personne ne peut encore se connecter. Déclarez qui a accès dans les options, puis redémarrez votre serveur :",
  "You can also plug your own login with the {auth} option.":
    "Vous pouvez aussi brancher votre propre connexion avec l'option {auth}.",
  "Sign in to your application first": "Connectez-vous d'abord à votre application",
  "Sign in": "Se connecter",
  "{name} uses the session of your application. Sign in there with an account allowed to open this admin panel.":
    "{name} utilise la session de votre application. Connectez-vous-y avec un compte autorisé à ouvrir ce panneau d'administration.",
  "{name} uses the session of your application. Sign in there with an account allowed to open this admin panel, then reload this page.":
    "{name} utilise la session de votre application. Connectez-vous-y avec un compte autorisé à ouvrir ce panneau d'administration, puis rechargez cette page.",
  "A Pro license is needed": "Une licence Pro est nécessaire",
  "Your account has a custom role, and custom roles need a Pro license. Ask an admin of {name} to add a license key.":
    "Votre compte a un rôle personnalisé, et les rôles personnalisés demandent une licence Pro. Demandez à un admin de {name} d'ajouter une clé de licence.",
  "This admin panel is restricted to some IP addresses ({authorizedIps} option), which needs a Pro license. Until one is set, nobody can come in.":
    "Ce panneau d'administration est réservé à certaines adresses IP (option {authorizedIps}), ce qui demande une licence Pro. Tant qu'aucune n'est définie, personne ne peut entrer.",
  "Set the key with the {license} option of the server or the {variable} environment variable, or remove {authorizedIps}.":
    "Définissez la clé avec l'option {license} du serveur ou la variable d'environnement {variable}, ou retirez {authorizedIps}.",
  "The admin panel could not be loaded": "Le panneau d'administration n'a pas pu être chargé",
  "Close menu": "Fermer le menu",
  "Open menu": "Ouvrir le menu",
  "Nothing to show yet": "Rien à afficher pour l'instant",
  "Your role does not give access to any section of this admin panel. Ask an admin to change it.":
    "Votre rôle ne donne accès à aucune section de ce panneau d'administration. Demandez à un admin de le modifier.",
  "Unable to reach the server": "Impossible de joindre le serveur",

  // Sidebar (src/shell/Sidebar.jsx)
  Updates: "Nouveautés",
  "All activities": "Toutes les activités",
  "Data operations": "Opérations sur les données",
  Discussions: "Discussions",
  Mentions: "Mentions",
  "Log out": "Se déconnecter",
  "Pro license of {email}": "Licence Pro de {email}",
  "Licensed to {email}": "Licence accordée à {email}",
  "Back to app": "Retour à l'application",
  "My account": "Mon compte",
  Main: "Principale",
  "Search or jump to…": "Rechercher…",

  // Command palette (src/shell/CommandPalette.jsx, src/ui/command.jsx)
  "Command palette": "Palette de commandes",
  "Search or type a command…": "Rechercher ou saisir une commande…",
  "No results for “{query}”": "Aucun résultat pour « {query} »",
  "Search in": "Rechercher dans",
  "Search “{query}” in {name}": "Rechercher « {query} » dans {name}",
  "Settings › {page}": "Réglages › {page}",
  "See the users": "Voir les utilisateurs",
  "Use the system theme": "Utiliser le thème du système",
  "Switch to the dark theme": "Passer au thème sombre",
  "Switch to the light theme": "Passer au thème clair",
  navigate: "naviguer",
  open: "ouvrir",

  // Theme (src/ui/theme.jsx)
  Theme: "Thème",
  System: "Système",
  Light: "Clair",
  Dark: "Sombre",

  // Sign-in (src/auth)
  "Powered by {name}": "Propulsé par {name}",
  Login: "Connexion",
  "Log in to {name}": "Connexion à {name}",
  "you@company.com": "vous@entreprise.com",
  "Log in": "Se connecter",
  "Continue with {name}": "Continuer avec {name}",
  "Enter your code": "Saisissez votre code",
  "If {email} can sign in with a code, we just sent it. It is valid for 10 minutes.":
    "Si {email} peut se connecter avec un code, nous venons de l'envoyer. Il est valable 10 minutes.",
  "6-digit code": "Code à 6 chiffres",
  "Use another email": "Utiliser une autre adresse email",
  "Send a new code": "Envoyer un nouveau code",
  "We send you a code by email, no password needed.": "Nous vous envoyons un code par email, sans mot de passe.",
  "Use a password instead": "Utiliser plutôt un mot de passe",
  "Email me a code instead": "Recevoir plutôt un code par email",
  "This account is not allowed to open this admin panel. Ask an admin to add your email address.":
    "Ce compte n'est pas autorisé à ouvrir ce panneau d'administration. Demandez à un admin d'ajouter votre adresse email.",
  "Your identity provider has not verified your email address.":
    "Votre fournisseur d'identité n'a pas vérifié votre adresse email.",
  "Your identity provider did not share an email address.":
    "Votre fournisseur d'identité n'a pas transmis d'adresse email.",
  "Sign in with an account of your organization.": "Connectez-vous avec un compte de votre organisation.",
  "This sign-in has expired. Try again.": "Cette connexion a expiré. Réessayez.",
  "The answer of your identity provider could not be verified. Try again.":
    "La réponse de votre fournisseur d'identité n'a pas pu être vérifiée. Réessayez.",
  "The sign-in was cancelled.": "La connexion a été annulée.",
  "Your identity provider could not be reached. Try again in a moment.":
    "Votre fournisseur d'identité est injoignable. Réessayez dans un instant.",
  "This account needs a Pro license on this admin panel. Ask an admin.":
    "Ce compte demande une licence Pro sur ce panneau d'administration. Adressez-vous à un admin.",
  "This way of signing in is not available.": "Ce mode de connexion n'est pas disponible.",
  "Single sign-on is not set up correctly on the server.":
    "L'authentification unique (SSO) n'est pas correctement configurée sur le serveur.",

  // Shared components (src/feedback, src/layout, src/ui)
  Breadcrumb: "Fil d'Ariane",
  Dismiss: "Fermer",
  "Select...": "Sélectionner...",
  "No options": "Aucune option",
  "Loading...": "Chargement...",
  "Create \"{value}\"": "Créer « {value} »",

  // Helpers (src/helpers)
  "Copied to the clipboard": "Copié dans le presse-papiers",
  "The text could not be copied": "Le texte n'a pas pu être copié",
  "Please confirm": "Confirmation",
  "Are you sure?": "Confirmez-vous cette action ?",
  Confirm: "Confirmer",
  "Your request has been successfully processed": "Votre demande a bien été traitée",
  "You are not authorized to execute this action": "Vous n'êtes pas autorisé à exécuter cette action",
};
