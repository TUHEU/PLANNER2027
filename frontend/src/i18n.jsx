import React, { createContext, useCallback, useContext, useMemo } from "react";

/* Le français est la langue d'origine : t("texte français") renvoie le texte tel quel en français,
   et sa traduction dans le dictionnaire EN en anglais. */

export const ERR_FR = {
  required: "Complète tous les champs obligatoires",
  too_long: "Le texte est trop long",
  bad_name: "Entre ton vrai nom complet (lettres uniquement, 2 caractères minimum)",
  bad_phone: "Entre un numéro de téléphone valide",
  pw_short: "Le mot de passe doit contenir au moins 8 caractères",
  pw_letters_digit: "Le mot de passe doit contenir des lettres et au moins un chiffre",
  pw_easy: "Ce mot de passe est trop facile à deviner",
  pw_same: "Le nouveau mot de passe doit être différent de l’ancien",
  bad_login: "Téléphone ou mot de passe incorrect",
  phone_used: "Ce numéro de téléphone est déjà utilisé",
  too_many: "Trop de tentatives. Réessaie dans 10 minutes.",
  wrong_current_password: "Le mot de passe actuel est incorrect",
  login_required: "Connecte-toi pour continuer",
  network: "Impossible de joindre le serveur",
  server: "Une erreur est survenue",
};

export function errText(err, t) {
  return t(ERR_FR[err && err.code] || ERR_FR.server);
}

const EN = {
  // Général
  "MON PLANNER": "MY PLANNER",
  "Enregistrement…": "Saving…",
  "Enregistré ✓": "Saved ✓",
  "Enregistrer": "Save",
  "Échec : le serveur ne répond pas.": "Failed: the server is not responding.",
  "Modifications non enregistrées": "Unsaved changes",
  "Dernier enregistrement :": "Last saved:",
  "Mon Planner 2027 — Mes objectifs, mon budget, ma vie": "My 2027 Planner — My goals, my budget, my life",
  "Mes objectifs, mon budget, ma vie": "My goals, my budget, my life",
  "Mon année": "My year",
  "Clique sur un mois pour ouvrir ses objectifs et son budget.": "Click a month to open its goals and budget.",
  "Écrire mes 5 objectifs": "Write my 5 goals",
  "Organise ton année, apaise ton esprit": "Organize your year, calm your mind",
  "Ouvrir mon planner →": "Open my planner →",
  "Pages": "Pages",
  "Non enregistré": "Not saved",
  "Chargement…": "Loading…",
  "← Précédent": "← Previous",
  "Suivant →": "Next →",
  "Le serveur est injoignable. Vérifie ta connexion puis réessaie.": "The server cannot be reached. Check your connection and try again.",

  // Objectifs
  "Mes objectifs": "My goals",
  "de l’année": "of the year",
  "Mes 5 objectifs": "My 5 goals",
  "Objectif": "Goal",
  "Atteint": "completed",
  "Coche un objectif quand tu l’as atteint.": "Check a goal when you have achieved it.",
  "Progression des objectifs": "Goal progress",
  "Ma vision pour": "My vision for",
  "Regard sur 2026": "Looking back at 2026",
  "Ce que j’ai aimé": "What I liked",
  "Ce que je n’ai pas aimé": "What I didn’t like",
  "Chaque petit pas compte.": "Every small step counts.",

  // Mois
  "OBJECTIF DU MOIS": "GOAL OF THE MONTH",
  "Aucun jour férié ce mois-ci": "No public holiday this month",
  "Jours fériés :": "Public holidays:",
  "Calendrier": "Calendar",
  "Retirer des dates importantes": "Remove from important dates",
  "Marquer comme date importante": "Mark as an important date",
  "Mon objectif du mois": "My goal for the month",
  "≈ date à confirmer selon l’observation de la lune": "≈ date to be confirmed according to the moon sighting",
  "Regard sur": "Looking back at",
  "Ce que j’aimerais améliorer ce mois-ci": "What I’d like to improve this month",
  "Mes projets du mois": "My projects this month",
  "Dates importantes": "Important dates",

  // Budget
  "BUDGET ET BILAN": "BUDGET AND REVIEW",
  "Revenus": "Income",
  "Charges fixes": "Fixed expenses",
  "Charges variables": "Variable expenses",
  "Loisirs": "Leisure",
  "Épargne": "Savings",
  "Source": "Source",
  "Poste": "Item",
  "Montant": "Amount",
  "ligne": "row",
  "montant": "amount",
  "Total": "Total",
  "+ ajouter une ligne": "+ add a row",
  "Épargne du mois": "Savings this month",
  "Prévu ce mois": "Planned this month",
  "Mis de côté": "Set aside",
  "TOTAL RESTE À VIVRE": "TOTAL LEFT TO LIVE ON",
  "Revenus − charges − loisirs − épargne mise de côté": "Income − expenses − leisure − savings set aside",
  "Bilan du mois": "Review of the month",
  "Ce qui a marché": "What worked",
  "Mon petit pas pour le mois prochain": "My small step for next month",

  // Bilan année / notes
  "Bilan de l’année": "Year review",
  "Mes objectifs atteints": "Goals I reached",
  "Ce que j’ai aimé chez moi cette année": "What I liked about myself this year",
  "Ce que je veux améliorer en 2028": "What I want to improve in 2028",
  "Ma plus grande fierté de l’année": "My greatest pride this year",
  "Mon mot pour 2028": "My word for 2028",
  "Notes": "Notes",

  // Pages conseils et guide
  "CONSEILS POUR MIEUX VENDRE": "TIPS TO SELL BETTER",
  "Comment mieux convertir tes clients ?": "How to better convert your customers?",
  "Recevoir des messages de clients intéressés, c’est une bonne chose. Mais savoir les accompagner jusqu’à la commande, c’est encore plus important.":
    "Receiving messages from interested customers is a good thing. But knowing how to guide them all the way to the order is even more important.",
  "Répondre trop tard": "Replying too late",
  "Un client intéressé peut rapidement se tourner vers un autre vendeur s’il n’obtient pas de réponse.":
    "An interested customer can quickly turn to another seller if they get no reply.",
  "Répondre rapidement.": "Reply quickly.",
  "Accueillir chaque client poliment.": "Welcome every customer politely.",
  "Préparer des réponses aux questions fréquentes.": "Prepare answers to frequently asked questions.",
  "Donner des informations incomplètes": "Giving incomplete information",
  "Un client hésite lorsqu’il ne comprend pas exactement ce que tu proposes.":
    "A customer hesitates when they don’t understand exactly what you offer.",
  "Présenter clairement le produit et son prix.": "Present the product and its price clearly.",
  "Expliquer la livraison et le paiement.": "Explain the delivery and the payment.",
  "Répondre simplement aux questions.": "Answer questions simply.",
  "Ne pas faire de suivi": "Not following up",
  "Certains clients sont intéressés, mais ne passent pas immédiatement commande.":
    "Some customers are interested but don’t order right away.",
  "Recontacter poliment les clients intéressés.": "Politely contact interested customers again.",
  "Éviter d’envoyer trop de messages.": "Avoid sending too many messages.",
  "Respecter leur décision.": "Respect their decision.",
  "CONSEILS :": "TIPS:",
  "À RETENIR": "TO REMEMBER",
  "Une bonne vente ne dépend pas uniquement du produit. La manière dont tu communiques avec tes clients peut aussi faire la différence.":
    "A good sale doesn’t depend only on the product. The way you communicate with your customers can also make the difference.",
  "Tu peux aller encore plus loin. Pour développer ton activité, tu as besoin des bonnes méthodes, des bons outils et d’une stratégie claire.":
    "You can go even further. To grow your business, you need the right methods, the right tools and a clear strategy.",
  "UNE OPPORTUNITÉ POUR ALLER PLUS LOIN": "A CHANCE TO GO FURTHER",
  "Et si tu développais aussi ton activité en ligne ?": "What if you also grew your business online?",
  "Que tu commences à vendre sur Internet ou que tu aies déjà une activité, ce guide t’aide à trouver des clients et à mieux les accompagner jusqu’à la commande.":
    "Whether you are starting to sell on the Internet or already have a business, this guide helps you find customers and guide them better all the way to the order.",
  "Que tu vendes avec ton propre stock ou sans stock, découvre des méthodes simples et pratiques pour avancer.":
    "Whether you sell with your own stock or without stock, discover simple and practical methods to move forward.",
  "LE GUIDE DU VENDEUR DIGITAL": "THE DIGITAL SELLER’S GUIDE",
  "Des méthodes simples pour trouver des clients et les transformer en commandes.":
    "Simple methods to find customers and turn them into orders.",
  "CONTENU DU GUIDE": "WHAT’S IN THE GUIDE",
  "Trouver tes premiers clients sur Facebook, TikTok et WhatsApp.": "Find your first customers on Facebook, TikTok and WhatsApp.",
  "Présenter ton produit et ton offre de façon claire et rassurante.": "Present your product and your offer clearly and reassuringly.",
  "Répondre aux clients avec confiance, grâce à 20 scripts WhatsApp prêts à copier.":
    "Reply to customers with confidence, thanks to 20 ready-to-copy WhatsApp scripts.",
  "Gérer les hésitations (« c’est cher », « je vais réfléchir ») et relancer poliment.":
    "Handle hesitations (“it’s expensive”, “I’ll think about it”) and follow up politely.",
  "Transformer une demande en commande, étape par étape.": "Turn an enquiry into an order, step by step.",
  "Calculer ton prix et ta marge avant de dépenser en publicité.": "Work out your price and your margin before spending on advertising.",
  "Te faire payer par Mobile Money en sécurité et éviter les pièges courants.":
    "Get paid safely by Mobile Money and avoid common traps.",
  "Suivre tes ventes avec un plan d’action de 30 jours.": "Track your sales with a 30-day action plan.",
  "BONUS OFFERT": "FREE BONUS",
  "20 IDÉES DE BUSINESS À LANCER AU CAMEROUN": "20 BUSINESS IDEAS TO START IN CAMEROON",
  "Un bonus pour découvrir différentes possibilités d’activités et trouver des idées adaptées à ses moyens et à ses objectifs.":
    "A bonus to discover different business possibilities and find ideas that fit your means and your goals.",
  "TARIF EXCEPTIONNEL RÉSERVÉ AUX ACHETEURS DU PLANNER 2027": "SPECIAL PRICE RESERVED FOR 2027 PLANNER BUYERS",
  "DÉCOUVRIR LE GUIDE": "DISCOVER THE GUIDE",
  "Un guide numérique complémentaire à ton Planner 2027.": "A digital guide that complements your 2027 Planner.",

  // WhatsApp
  "Bonjour, j’ai besoin d’aide pour mon Planner 2027.": "Hello, I need help with my 2027 Planner.",
  "Bonjour, je veux découvrir le Guide du Vendeur Digital à 5 900 FCFA (tarif Planner 2027).":
    "Hello, I’d like to discover the Digital Seller’s Guide at 5,900 FCFA (Planner 2027 price).",
  "Obtenir le guide sur WhatsApp": "Get the guide on WhatsApp",
  "Écris-nous sur ce numéro pour recevoir le Guide du Vendeur Digital au tarif Planner 2027 (5 900 FCFA) :":
    "Write to us on this number to get the Digital Seller’s Guide at the Planner 2027 price (5,900 FCFA):",
  "Fermer": "Close",
  "Contactez-nous sur WhatsApp": "Contact us on WhatsApp",
  "Une question, un mot de passe oublié ou un souci avec ton compte ? Écris-nous sur ce numéro :":
    "A question, a forgotten password or a problem with your account? Write to us on this number:",
  "Ouvrir WhatsApp": "Open WhatsApp",
  "Copier le numéro": "Copy the number",
  "Copié ✓": "Copied ✓",
  "Contact WhatsApp": "WhatsApp contact",

  // Connexion / inscription
  "Au moins 8 caractères, avec une lettre et un chiffre": "At least 8 characters, with a letter and a digit",
  "Masquer": "Hide",
  "Afficher": "Show",
  "Les deux mots de passe ne sont pas identiques": "The two passwords are not the same",
  "Connexion": "Log in",
  "Créer mon compte": "Create my account",
  "Content de te revoir": "Good to see you again",
  "Commence ton année 2027": "Start your 2027 year",
  "ACCÈS À MON PLANNER": "ACCESS MY PLANNER",
  "NOUVEAU COMPTE": "NEW ACCOUNT",
  "Nom complet": "Full name",
  "Lettres uniquement (accents, espace, tiret et apostrophe acceptés)": "Letters only (accents, space, hyphen and apostrophe allowed)",
  "Ton nom complet": "Your full name",
  "Téléphone": "Phone number",
  "Indicatif du pays": "Country calling code",
  "Entre ton numéro sans l’indicatif du pays": "Enter your number without the country calling code",
  "Numéro de téléphone": "Phone number",
  "Notifications": "Notifications",
  "Activer les notifications": "Enable notifications",
  "Aucune notification pour le moment.": "No notifications yet.",
  "Bienvenue ! Ton compte est créé.": "Welcome! Your account has been created.",
  "Tu es connecté·e. Ravi·e de te revoir !": "You’re signed in. It’s good to see you again!",
  "Tes informations sont bien enregistrées.": "Your information has been saved.",
  "Nouvelle connexion détectée sur ton compte.": "A new sign-in to your account was detected.",
  "Exemple : +237 677 12 34 56": "Example: +237 677 12 34 56",
  "Exemple : nom@exemple.com (minuscules uniquement, commence par une lettre, pas de double point)":
    "Example: name@example.com (lowercase only, must start with a letter, no double dots)",
  "Mot de passe": "Password",
  "8 caractères minimum, avec une lettre et un chiffre": "At least 8 characters, with a letter and a digit",
  "Confirmer le mot de passe": "Confirm the password",
  "Veuillez patienter…": "Please wait…",
  "Se connecter": "Log in",
  "Pas encore de compte ?": "No account yet?",
  "Créer un compte": "Create an account",
  "Mot de passe oublié ?": "Forgot your password?",
  "Tu as déjà un compte ?": "Already have an account?",

  // Réglages
  "Réglages": "Settings",
  "Mon compte": "My account",
  "Se déconnecter maintenant ?": "Log out now?",
  "Oui, me déconnecter": "Yes, log me out",
  "Annuler": "Cancel",
  "Se déconnecter": "Log out",
  "Tu as des modifications non enregistrées. Te déconnecter quand même ?": "You have unsaved changes. Log out anyway?",
  "Langue": "Language",
  "Aide : comment fonctionne le planner": "Help: how the planner works",
  "Besoin d’aide ?": "Need help?",
  "Modifier mon profil": "Edit my profile",
  "Changer mon mot de passe": "Change my password",
  "Mot de passe actuel": "Current password",
  "Nouveau mot de passe": "New password",
  "Thème": "Theme",
  "Les pages": "The pages",
  "Le planner reprend les 30 pages du PDF : objectifs, 12 mois (objectif du mois + budget et bilan), bilan de l’année, notes et deux pages de conseils. Utilise le menu à gauche (bouton « Pages » sur téléphone) ou les boutons Précédent / Suivant.":
    "The planner has the 30 pages of the PDF: goals, 12 months (goal of the month + budget and review), year review, notes and two tips pages. Use the menu on the left (the “Pages” button on a phone) or the Previous / Next buttons.",
  "Rien n’est sauvegardé tant que tu n’as pas cliqué sur « Enregistrer » en bas de la page. Un point orange dans le menu signale une page modifiée. Ton travail est rangé dans ton compte : tu le retrouves sur tous tes appareils.":
    "Nothing is saved until you click “Save” at the bottom of the page. An orange dot in the menu shows a page with changes. Your work is stored in your account, so you find it on all your devices.",
  "Le calendrier": "The calendar",
  "Clique sur un jour pour le marquer comme date importante, clique encore pour l’enlever. Les jours fériés sont en couleur foncée.":
    "Click a day to mark it as an important date, click again to remove it. Public holidays are shown in a dark colour.",
  "Le budget": "The budget",
  "Remplis tes revenus et tes charges : les totaux se calculent tout seuls. Reste à vivre = revenus − charges fixes − charges variables − loisirs − épargne mise de côté. Le lien « + ajouter une ligne » ajoute une ligne à un tableau.":
    "Fill in your income and expenses: the totals calculate themselves. Left to live on = income − fixed expenses − variable expenses − leisure − savings set aside. The “+ add a row” link adds a row to a table.",
  "Ici tu peux changer ta langue, ton thème, tes informations et ton mot de passe. Tes pages sont privées : personne d’autre ne peut les voir.":
    "Here you can change your language, theme, details and password. Your pages are private: nobody else can see them.",

  // Erreurs serveur
  [ERR_FR.required]: "Please fill in all required fields",
  [ERR_FR.too_long]: "The text is too long",
  [ERR_FR.bad_name]: "Enter your real full name (letters only, at least 2 characters)",
  [ERR_FR.bad_phone]: "Enter a valid phone number",
  [ERR_FR.pw_short]: "The password must contain at least 8 characters",
  [ERR_FR.pw_letters_digit]: "The password must contain letters and at least one digit",
  [ERR_FR.pw_easy]: "This password is too easy to guess",
  [ERR_FR.pw_same]: "The new password must be different from the old one",
  [ERR_FR.bad_login]: "Wrong phone number or password",
  [ERR_FR.phone_used]: "This phone number is already in use",
  [ERR_FR.too_many]: "Too many attempts. Try again in 10 minutes.",
  [ERR_FR.wrong_current_password]: "The current password is incorrect",
  [ERR_FR.login_required]: "Please log in to continue",
  [ERR_FR.network]: "Cannot reach the server",
  [ERR_FR.server]: "Something went wrong",
};

export const EN_DICTIONARY = EN;

const Ctx = createContext({ lang: "fr", t: (s) => s, setLang: () => {} });

export function LangProvider({ lang, setLang, children }) {
  const t = useCallback((fr) => (lang === "en" ? EN[fr] ?? fr : fr), [lang]);
  const value = useMemo(() => ({ lang, t, setLang }), [lang, t, setLang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);
