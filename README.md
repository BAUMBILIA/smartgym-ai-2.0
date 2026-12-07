# SmartGym AI

SmartGym AI est une application web de suivi fitness avec analyse de posture et détection des mouvements dans le navigateur.

L’application utilise React, TypeScript, Vite et MediaPipe.

## Fonctionnalités

- Analyse des mouvements avec la caméra.
- Détection de la posture dans le navigateur.
- Comptage des répétitions.
- Bibliothèque d’exercices.
- Guide technique.
- Tableau de statistiques.
- Coach sportif en direct.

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

## Sécurité

Ne publiez jamais `.env`, `.env.local`, une clé API, un jeton ou un mot de passe. Le fichier `.env.example` est un modèle sans valeur secrète.

La clé `GEMINI_API_KEY`, si elle est utilisée par une future fonctionnalité, ne doit pas être injectée dans le JavaScript public du navigateur. Utilisez un backend ou une fonction serverless pour conserver cette clé côté serveur.

## Licence

Projet privé appartenant à BAUMBILIA.
