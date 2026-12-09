# SmartGym AI

<p align="center">
  <a href="https://baumbilia.github.io/smartgym-ai-2.0/">
    <img src="public/smartgym-logo.png" alt="Logo SmartGym AI" width="360">
  </a>
</p>

<p align="center">
  <a href="https://baumbilia.github.io/smartgym-ai-2.0/"><strong>Ouvrir et tester l’application SmartGym AI →</strong></a>
</p>

SmartGym AI est une application web de suivi fitness avec analyse de posture et détection des mouvements dans le navigateur. Le logo fourni est utilisé comme identité visuelle de l’application.

L’application utilise React, TypeScript, Vite et MediaPipe.

## Fonctionnalités

- Analyse des mouvements avec la caméra.
- Détection de la posture dans le navigateur.
- Comptage des répétitions.
- Affichage caméra agrandissable en plein écran sur téléphone et ordinateur.
- Bibliothèque d’exercices.
- Guide technique.
- Tableau de statistiques.
- Coach sportif en direct.
- Animation vidéo d’ouverture de 5 secondes avec accès automatique à l’application.
- Interface responsive pour téléphone, tablette et ordinateur, avec modes jour et nuit mémorisés.
- Guide de première utilisation avec possibilité de le revoir depuis l’onglet Guide technique.
- Animation vidéo d’ouverture de 5 secondes avec accès automatique à l’application.

## Comment l’application a été créée

SmartGym AI est une application frontend qui s’exécute directement dans le navigateur. Elle a été construite avec **React**, **TypeScript**, **Vite** et **Tailwind CSS**. Le code de l’interface se trouve dans `src/components/`, les exercices et leurs paramètres dans `src/data/`, et la logique de suivi de posture dans `src/engine/`.

### Modèle de vision et analyse de posture

La détection est réalisée localement avec **MediaPipe Tasks Vision**, et plus précisément le modèle **Pose Landmarker Lite**. Le modèle `.task` est chargé depuis le stockage public MediaPipe de Google, tandis que le moteur WebAssembly MediaPipe est servi dans `public/mediapipe-wasm/`. La caméra ou la vidéo est analysée dans le navigateur : les images ne sont pas envoyées à un serveur par cette application.

Les points du squelette détectés par MediaPipe sont ensuite utilisés par le code de SmartGym AI pour calculer des angles, évaluer la posture, compter les répétitions et afficher des conseils. Il ne s’agit pas d’un diagnostic médical.

### Voix du coach

Les consignes vocales utilisent l’API native **Web Speech / SpeechSynthesis** du navigateur, avec une langue française `fr-FR`. Sur téléphone, le navigateur peut exiger une action de l’utilisateur avant d’autoriser la voix : appuyez sur **Démarrer l’analyse** ou sur le bouton audio. Vérifiez également que le téléphone n’est pas en mode silencieux et que le volume multimédia est suffisamment élevé. La disponibilité de la voix française dépend du navigateur et du système du téléphone.

### API et modèles d’IA générative

La version actuelle n’a pas besoin de clé API pour l’analyse de posture et n’envoie pas les séances vers un backend. La dépendance Gemini présente dans `package.json` est conservée pour une éventuelle fonctionnalité future, mais elle n’est pas utilisée par le pipeline actuel de détection. Aucune clé Gemini ou autre secret ne doit être publié dans ce dépôt frontend.

### Publication

Vite compile l’application dans `dist/`. GitHub Pages publie uniquement le contenu compilé de la branche `gh-pages`. La configuration `base: '/smartgym-ai-2.0/'` permet aux fichiers JavaScript, CSS et MediaPipe de fonctionner sous l’URL du dépôt.

### Identité visuelle et adaptation

Le logo SmartGym AI fourni est disponible dans `public/smartgym-logo.png` et apparaît dans l’interface. La palette reprend le noir, le gris métallique et le doré du logo. Le bouton avec l’icône lune ou soleil permet de choisir le mode nuit ou le mode jour, et le choix est conservé dans le navigateur.

La mise en page utilise des grilles fluides, des tailles adaptatives et des zones tactiles d’au moins 44 pixels. Elle s’adapte aux téléphones Android et iPhone, aux Pixel, aux tablettes et aux écrans de bureau. Le mode caméra peut aussi être agrandi en plein écran lorsque le navigateur le permet.

### Animation du logo

L’animation officielle du logo est versionnée dans [`docs/assets/smartgym-logo-animation.mp4`](docs/assets/smartgym-logo-animation.mp4). Sur les interfaces GitHub qui autorisent la lecture vidéo intégrée, elle est configurée pour démarrer sans son et se répéter en boucle :

<video src="docs/assets/smartgym-logo-animation.mp4" autoplay loop muted playsinline controls width="100%"></video>

Si GitHub ou un autre lecteur Markdown bloque la lecture automatique, utilisez le [lien direct vers la vidéo](docs/assets/smartgym-logo-animation.mp4).

## Installation rapide

### macOS ou Linux

```bash
git clone https://github.com/BAUMBILIA/smartgym-ai-2.0.git
cd smartgym-ai-2.0
npm install
npm run dev
```

### Windows PowerShell

```powershell
git clone https://github.com/BAUMBILIA/smartgym-ai-2.0.git
Set-Location smartgym-ai-2.0
npm install
npm run dev
```

### Windows CMD

```cmd
git clone https://github.com/BAUMBILIA/smartgym-ai-2.0.git
cd smartgym-ai-2.0
npm install
npm run dev
```

Ouvrez ensuite l’adresse indiquée par Vite, généralement `http://localhost:3000`.

## Build de production

```bash
npm install
npm run build
npm run preview
```

Le build est généré dans `dist/`.

## Documentation

- [Guide d’installation](docs/INSTALLATION.md)
- [Guide de déploiement GitHub Pages](docs/DEPLOYMENT.md)

## Kanban du projet

Le suivi scientifique et technique du projet est disponible dans le [Kanban SmartGym IA](https://github.com/users/BAUMBILIA/projects/1). Il est public, lié par défaut au dépôt `BAUMBILIA/smartgym-ai-2.0`, et contient les tâches, leur statut et les étapes de travail. Les collaborateurs invités avec les droits d’écriture ou d’administration peuvent consulter et modifier les éléments selon leur rôle GitHub.

## Sécurité

Ne publiez jamais `.env`, `.env.local`, une clé API, un jeton ou un mot de passe. Le fichier `.env.example` est un modèle sans valeur secrète.

La clé `GEMINI_API_KEY`, si elle est utilisée par une future fonctionnalité, ne doit pas être injectée dans le JavaScript public du navigateur. Utilisez un backend ou une fonction serverless pour conserver cette clé côté serveur.

## Équipe du projet

Les membres de l’équipe scolaire SmartGym AI sont :

- [BAUMBILIA](https://github.com/BAUMBILIA) — gestion du dépôt et de la publication.
- Christian — membre de l’équipe de projet.
- Yahya Cissé — collaborateur GitHub associé au compte [Onizuka5430](https://github.com/Onizuka5430).
- Sow Aliou — membre de l’équipe de projet.

L’équipe est encadrée par **Mohamed Talawi**, enseignant responsable du suivi pédagogique du projet.

Cette liste présente l’équipe du projet. Les pseudos GitHub de Christian et de Sow Aliou pourront être ajoutés lorsque leurs comptes seront confirmés.

## Licence

Projet réalisé par l’équipe de collaborateurs de SmartGym AI dans le cadre d’un projet scolaire. BAUMBILIA assure actuellement la gestion du dépôt GitHub avec les collaborateurs autorisés.

Aucune licence open source n’est déclarée pour le moment. Cela signifie que le code, les visuels et les ressources du projet ne peuvent pas être réutilisés, copiés ou redistribués comme un projet open source sans l’accord de l’équipe.
