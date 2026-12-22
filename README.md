# HiveQG

HiveQG est une interface React en français pour le forum Laravel. L’interface reprend les univers visuels des deux maquettes tout en remplaçant leurs données de démonstration par des requêtes API. Les fonctions sans route serveur sont explicitement présentées comme locales et temporaires.

L’interface reprend la composition desktop des maquettes et adapte les colonnes sous 900 px et 760 px. Ces breakpoints empilent les formulaires et les panneaux sans changer la composition desktop.

## Arborescence

```text
.
├── .env.example
├── index.html
├── src/
│   ├── App.jsx
│   ├── App.css
│   ├── index.css
│   ├── main.jsx
│   ├── assets/
│   │   ├── fonts/              Polices locales des maquettes
│   │   ├── images/             Illustration du mur des âmes
│   │   └── img/                Image d’arrière-plan de bienvenue
│   ├── components/
│   │   ├── BoatCanvas.jsx
│   │   ├── CommandGuide.jsx
│   │   ├── HoldButton.jsx
│   │   ├── Icons.jsx
│   │   ├── KeyRegistrationForm.jsx
│   │   ├── MainLayout.jsx
│   │   ├── ProtectedRoute.jsx
│   │   ├── Raven.jsx
│   │   ├── StatusMessage.jsx
│   │   ├── TopicCard.jsx
│   │   └── TopicDrawer.jsx
│   ├── contexts/
│   │   ├── AuthContext.jsx
│   │   └── authContext.js
│   ├── hooks/
│   │   └── useAuth.js
│   ├── pages/
│   │   ├── AuthenticationPage.jsx
│   │   ├── BoardPage.jsx
│   │   ├── ComposeTopicPage.jsx
│   │   ├── IdentityPage.jsx
│   │   ├── LexiconPage.jsx
│   │   ├── RegistrationPage.jsx
│   │   ├── WelcomePage.jsx
│   │   └── WellPage.jsx
│   └── services/
│       ├── apiClient.js
│       ├── authApi.js
│       ├── forumApi.js
│       └── localCipher.js
└── vite.config.js
```

Les fichiers `src/maquette-bienvenue.html`, `src/maquette.html` et `api.json` sont conservés comme références. Le dossier `abyss-backend/` contient l’API Laravel ; son flux de connexion a été adapté pour vérifier les défis signés avec GnuPG côté serveur.

## Installation et lancement

Prérequis : Node.js compatible avec Vite 8, npm, un navigateur moderne et l’API Laravel démarrée.

```bash
npm install
cp .env.example .env
npm run dev
```

L’application est ensuite disponible à l’adresse indiquée par Vite, généralement `http://localhost:5173`.

Pour vérifier et construire la version de production :

```bash
npm run lint
npm run build
npm run preview
```

Le projet utilise React, React Router, Vite et OpenPGP.js. OpenPGP.js est chargé à la demande pour lire et valider une clé publique lors de l’inscription ; il ne signe rien dans le navigateur. Comme la maquette, le projet charge aussi Grenze Gotisch et IM Fell English depuis Google Fonts.

## Configuration de l’API

Créer un fichier `.env` à partir de `.env.example` :

```dotenv
VITE_API_BASE_URL=http://127.0.0.1:8000/api
```

Cette variable est l’URL complète du préfixe API Laravel. Le client retire les barres obliques terminales et ajoute les chemins (`/topics`, `/login`, etc.). Toute variable exposée par Vite est intégrée au code public : n’y placer aucun secret.

En développement, l’API doit être accessible à cette adresse et autoriser les requêtes provenant de l’origine Vite par sa configuration CORS. Après toute modification du fichier `.env`, redémarrer Vite. Les erreurs HTTP et les erreurs réseau sont affichées dans les pages concernées.

## Pages et routes de navigation

| URL | Page | Fonctionnement |
| --- | --- | --- |
| `/` | Bienvenue | Présente les règles et le flux d’inscription. Le formulaire de clé publique est utilisable directement sur la page ; après confirmation de création par l’API, il redirige vers `/obole`. |
| `/veillee` | Veillée | Charge les sujets et les réponses réels, permet de rechercher, filtrer les pierres gardées dans l’onglet et d’ouvrir un sujet. |
| `/inhumer` | Inhumation | Formulaire authentifié de création d’un sujet. |
| `/sceller` | Inscription | Valide une clé publique OpenPGP dans le navigateur, puis l’envoie à l’API. Après confirmation de création, la page redirige vers `/obole` avec un bref message de succès. |
| `/obole` | Connexion | Tire un défi, affiche une commande GnuPG à lancer dans le terminal, puis transmet à l’API le bloc complet signé collé par la personne. |
| `/puits` | Puits | Murmures éphémères en mémoire de l’onglet et outil local de chiffrement d’urne. |
| `/sceau` | Identité | Affiche l’identité, propose de créer un profil et affiche les membres renvoyés par l’API. |
| `/lexique` | Lexique | Glossaire français filtrable, sans données de membre inventées. |

`/inhumer` et `/sceau` sont protégées. Sans session, l’utilisateur est redirigé vers `/obole`. Après validation de la signature par l’API, le token Bearer est vérifié sur `/user`, enregistré dans le stockage local du navigateur, puis l’utilisateur est redirigé vers `/veillee`. Au rechargement, le token enregistré est revérifié auprès de `/user`. Un utilisateur dont la session est déjà reconnue est redirigé de `/obole` vers `/veillee`.

## Composants

Les composants d’interface sont dans `src/components/`. Les composants visuels reçoivent leurs données par props plutôt que d’appeler directement l’API, sauf le tiroir de sujet qui charge le détail sélectionné.

| Composant | Props | Rôle |
| --- | --- | --- |
| `MainLayout` | Aucune | Cadre des pages du forum : navigation, thème, contrôles clavier, corbeau, éclair, son ambiant synthétisé localement et illustration de bas de page. Le halo qui suivait le pointeur a été supprimé globalement ; le grain décoratif reste désactivé sur `/veillee`. |
| `ProtectedRoute` | Aucune | Attend la restauration de session, puis rend ses routes enfants ou redirige vers la connexion. |
| `StatusMessage` | `LoadingMessage({ children })`, `ErrorMessage({ children, onRetry? })`, `EmptyMessage({ children, className? })` | Messages cohérents d’attente, d’erreur réessayable et de liste vide. |
| `HoldButton` | `disabled`, `onComplete`, `children`, `label` | Demande un appui maintenu avant de lancer une action, avec prise en charge du clavier et des préférences de mouvement réduit. |
| `KeyRegistrationForm` | Aucune | Soumet la clé publique du formulaire ; la validation, l’appel API et la redirection après confirmation sont gérés par `useKeyRegistration`. |
| `CommandGuide` | Aucune | Génère des commandes GnuPG adaptées à Linux, macOS ou Windows ; les commandes peuvent être copiées. |
| `CommandCard` | `kind`, `system`, `onSystemChange`, `name`, `challenge?` | Affiche une commande GnuPG adaptée au système sélectionné. En mode `sign`, elle incorpore le défi courant et le nom de clé saisi ; le bouton copie la commande. |
| `BoatCanvas` | `progress` (nombre de 0 à 1) | Dessine et anime la barque et le passeur dans un canvas. |
| `Raven` | `enabled` | Dessine le corbeau, le fait se poser sur une pierre visible (ou sur la navigation si la liste est vide), puis le déplace entre les éléments visibles. Gère ses réactions et son interaction de glisser-déposer. |
| `Icon` | `name`, `className?` | Fournit les SVG d’interface réutilisés. |
| `TopicCard` | `topic`, `replies`, `onOpen`, `shape?`, `depth?`, `saved?` | Affiche un sujet réel sous forme de pierre, son activité et son état de sauvegarde ; transmet son ouverture à la page. |
| `TopicDrawer` | `topic`, `replies`, `onClose`, `onRefresh`, `saved`, `onToggleSaved` | Affiche un sujet et ses réponses, charge son détail et permet une réponse authentifiée. N’affiche pas d’offrande fictive, car l’API ne fournit pas cette action. |

## Pages

| Fichier | Responsabilité et données |
| --- | --- |
| `WelcomePage.jsx` | Page d’accueil indépendante du cadre de navigation. Présente les règles, l’inscription, les commandes de génération de clé et des liens vers la veillée et le lexique. |
| `RegistrationPage.jsx` | Page d’inscription complémentaire : réutilise `KeyRegistrationForm` et `CommandGuide`. |
| `AuthenticationPage.jsx` | Gère le défi et son compte à rebours, le nom de clé, la commande GnuPG et le collage du bloc signé. Le navigateur ne demande ni ne lit de clé privée ou de phrase de passe. |
| `BoardPage.jsx` | Charge sujets et réponses, regroupe les sujets selon leur dernière activité, filtre par recherche et ouvre `TopicDrawer`. Les pierres gardées sont enregistrées localement dans le navigateur. |
| `ComposeTopicPage.jsx` | Valide et envoie un sujet avec l’utilisateur connecté. L’étiquette d’anonymat et le contenu suivent le contrat Laravel. |
| `WellPage.jsx` | Contient les murmures d’une minute en mémoire et les formulaires de chiffrement/déchiffrement local. Aucun message n’est envoyé à l’API. |
| `IdentityPage.jsx` | Lit l’utilisateur, les profils et les membres ; permet la création d’un profil et la déconnexion via l’API. La liste de membres est réelle ; les pactes ne sont pas proposés faute de route API. |
| `LexiconPage.jsx` | Filtre les définitions de l’interface et explique les termes utilisés dans les pages. |

## Fichiers importants

| Fichier | Rôle |
| --- | --- |
| `src/App.jsx` | Déclare les routes React Router, l’ordre des layouts et le `AuthProvider`. |
| `src/main.jsx` | Point d’entrée React ; importe les feuilles de style et monte l’application. |
| `src/index.css` | Polices locales, variables de couleur, styles globaux et préférence de mouvement réduit. |
| `src/App.css` | Mise en page, styles des composants, animations et breakpoints PC/tablette. |
| `src/contexts/AuthContext.jsx` | Garde le token et l’utilisateur en mémoire, persiste le token Bearer après vérification, restaure la session au rechargement et demande la déconnexion à l’API. |
| `src/contexts/authContext.js` | Définit le contexte partagé par le provider et le hook. |
| `src/hooks/useAuth.js` | Hook d’accès au contexte d’authentification ; signale une erreur s’il est appelé hors provider. |
| `src/hooks/useKeyRegistration.js` | Valide la clé publique, appelle l’API, affiche les erreurs sans quitter la page et ne redirige vers `/obole` qu’après une réponse de création confirmée. |
| `src/services/apiClient.js` | Centralise l’URL, les en-têtes JSON, le Bearer token, l’analyse des réponses et les erreurs HTTP. |
| `src/services/authApi.js` | Routes d’inscription et de session, lecture de clé publique et envoi de `{ challenge_id, signed_message }`. |
| `src/services/forumApi.js` | Routes de sujets, réponses, profils et utilisateurs ; construit leurs payloads Laravel. |
| `src/services/localCipher.js` | Chiffrement AES-GCM local du cryptex, avec clé dérivée par PBKDF2. |
| `src/assets/fonts/` | Fichiers locaux d’Alegreya, Courier Prime et Old Standard TT (chiffres, comme dans la maquette). |
| `src/assets/images/mur-ames.webp` | Illustration de fond utilisée au pied des pages du forum. |
| `src/assets/img/johan.jpg` | Image locale de fond de la page de bienvenue. |
| `index.html` | Langue française, titre, métadonnées et chargement des polices Grenze Gotisch et IM Fell English utilisées dans la maquette. |
| `vite.config.js` | Configuration du serveur de développement et du build. |
| `.env.example` | Exemple de configuration non sensible de l’URL API. |

## Routes API utilisées

La base des chemins est `VITE_API_BASE_URL`, généralement `http://127.0.0.1:8000/api`.

| Méthode et chemin | Appel depuis le front | Authentification |
| --- | --- | --- |
| `POST /users` | Inscrire une clé publique (`{ public_key }`) | Non |
| `GET /generate-challenge` | Obtenir `challenge`, `challenge_id`, `expires_in` (secondes) et `expires_at` (date ISO) | Non |
| `POST /login` | Envoyer `{ challenge_id, signed_message }`, où `signed_message` est le bloc complet `gpg --clearsign` ; reçoit le token et le pseudo | Non |
| `GET /user` | Charger le compte courant après connexion | Bearer |
| `DELETE /logout` | Révoquer la session côté API | Bearer |
| `GET /topics` | Charger le registre des sujets | Non |
| `GET /topics/{id}` | Charger le sujet ouvert | Non |
| `POST /topics` | Créer un sujet (`user_id`, `title`, `content`, `is_anonym`) | Bearer |
| `GET /replies` | Charger les réponses | Non |
| `POST /replies` | Répondre (`topic_id`, `user_id`, `content`, `is_anonyme`) | Bearer |
| `GET /profils` | Charger les profils | Bearer |
| `POST /profils` | Créer un profil, éventuellement avec avatar | Bearer |
| `GET /users` | Charger les membres retournés par l’API | Non |

Les formes effectivement renvoyées par le backend peuvent différer du schéma OpenAPI : le contenu de sujet est traité comme texte ou tableau, les réponses utilisent notamment `reply_id`, `topic_id`, `is_anonyme` et le champ orthographié `creted_at`. L’interface accepte ces variantes.

Les routes API ne couvrent pas les murmures, les offrandes et les pactes. Les offrandes et les pactes ne sont donc pas présentés comme des actions dans l’interface ; le lexique précise cette limite. Le cryptex est un outil entièrement local. Il n’utilise pas le chiffrement XOR de démonstration de la maquette.

## Authentification par défi signé

1. À l’inscription, le navigateur lit et valide la clé publique ASCII Armor avec OpenPGP.js, puis envoie uniquement `{ public_key }` à `POST /users`.
2. À la connexion, `GET /generate-challenge` retourne une chaîne aléatoire, un UUID et son expiration. Le serveur garde le défi cinq minutes ; l’interface utilise l’horodatage renvoyé pour son anneau de compte à rebours.
3. La personne choisit le nom de sa clé et lance dans son terminal la commande affichée, qui utilise `gpg --clearsign`. La clé privée reste dans son trousseau GnuPG local. Le navigateur ne la demande, ne la lit, ne la signe et ne la stocke jamais.
4. La personne colle l’intégralité du bloc `BEGIN PGP SIGNED MESSAGE` à `END PGP SIGNATURE` dans « La pièce scellée ». Le navigateur envoie uniquement `{ challenge_id, signed_message }` à `POST /login`.
5. Laravel extrait l’empreinte annoncée par la signature pour retrouver le compte, importe uniquement la clé publique déjà enregistrée dans un répertoire GnuPG temporaire, puis demande à GnuPG de vérifier cryptographiquement la signature et son contenu par rapport au défi en cache. Un défi manquant/expiré ou une signature invalide ne crée pas de session.
6. Après vérification de la signature, l’API retourne un token. Le client demande le compte à `GET /user`, puis enregistre le token Bearer dans le stockage local avant de rediriger vers `/veillee`. Le token est placé dans l’en-tête `Authorization: Bearer …` des requêtes protégées. Au rechargement, le client revalide le token avec `GET /user` ; une réponse 401 supprime la session enregistrée. Un utilisateur déjà connecté qui ouvre `/obole` est redirigé vers `/veillee`.

Le backend doit avoir l’exécutable `gpg` disponible dans son environnement. Chaque vérification utilise un trousseau temporaire isolé, limité à la clé publique enregistrée, avec des délais d’exécution bornés et un nettoyage après l’opération. Le challenge est à usage unique et sa durée de vie est de cinq minutes. Les routes et payloads sont décrits dans `api.json` et `abyss-backend/api.json`.

Les tests d’intégration de cette connexion génèrent une vraie clé GnuPG temporaire et vérifient l’acceptation d’une signature valide, le rejet d’un défi différent, le rejet d’un texte signé altéré et le rejet d’un défi expiré :

```bash
cd abyss-backend
php artisan test --filter=AuthSignedMessageTest
```

## Notes sur les données et la confidentialité

- Les sujets, réponses, utilisateurs et profils affichés viennent de l’API ; l’interface ne préremplit aucun exemple de sujet, de réponse, de clé ou de membre.
- Le texte caviardé entre `||` est seulement masqué visuellement. Il est toujours transmis comme texte dans le contenu du sujet.
- Les marques de sauvegarde sont locales et ne sont pas des données validées ou conservées par le forum. Elles sont persistées dans le stockage local du navigateur.
- Les murmures sont en mémoire de page et disparaissent au bout d’une minute. Ils ne sont jamais envoyés à l’API.
- L’urne locale utilise AES-GCM avec un sel aléatoire et PBKDF2-SHA-256 (310 000 itérations). La phrase de scellement n’est pas conservée.
- Les breakpoints de `src/App.css` conservent la mise en page desktop et empilent les colonnes pour les fenêtres plus étroites.
