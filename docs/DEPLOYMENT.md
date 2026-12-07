# Déploiement GitHub Pages

Cette application utilise Vite. GitHub Pages doit donc publier le dossier compilé `dist/`, et non pas directement `src/`.

## URL prévue

Le dépôt s’appelle `smartgym-ai-2.0`. L’URL du site sera :

```text
https://baumbilia.github.io/smartgym-ai-2.0/
```

## Configuration Vite

Le fichier `vite.config.ts` contient :

```ts
base: '/smartgym-ai-2.0/'
```

Cette valeur est nécessaire pour que les fichiers JavaScript, CSS et les ressources MediaPipe utilisent le bon sous-chemin.

## Activer GitHub Pages

1. Ouvrez le dépôt sur GitHub.
2. Allez dans **Settings**.
3. Ouvrez **Pages**.
4. Dans **Build and deployment**, choisissez **GitHub Actions** comme source.
5. Ouvrez l’onglet **Actions**.
6. Lancez ou vérifiez le workflow **Deploy SmartGym to GitHub Pages**.

Le workflow installe les dépendances, exécute `npm run build`, puis publie `dist/`.

## Publier une modification

Après une modification locale :

```bash
git add .
git commit -m "Mettre à jour SmartGym AI"
git push origin main
```

Chaque push sur `main` déclenche le déploiement automatique.

## Tester le build localement

```bash
npm install
npm run build
npm run preview
```

`npm run preview` sert uniquement à vérifier le build localement. Ce n’est pas un serveur de production.

## Dépôt privé et visibilité

Selon le forfait GitHub, GitHub Pages peut ne pas être disponible pour un dépôt privé. Si GitHub refuse l’activation, il faudra soit utiliser un forfait compatible, soit rendre le dépôt public après avoir supprimé toutes les données sensibles, soit utiliser Vercel, Netlify, Cloudflare Pages ou Azure Static Web Apps.

Un site GitHub Pages publié est accessible sur Internet. Ne publiez donc jamais de clé API, de mot de passe, de jeton ou de donnée privée.

## Clé Gemini

Ne mettez pas la valeur de `GEMINI_API_KEY` dans GitHub Pages, dans `vite.config.ts` ou dans le bundle frontend. Une clé injectée au build est récupérable par les visiteurs.

Pour utiliser Gemini en production, ajoutez un backend ou une fonction serverless qui conserve la clé côté serveur. Le frontend doit appeler ce backend sans recevoir la clé secrète.
