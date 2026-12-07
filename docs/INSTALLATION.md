# Installation de SmartGym AI

## Prérequis

Installez Git et Node.js 20 ou une version plus récente.

Vérifiez l’installation :

```bash
git --version
node --version
npm --version
```

## Télécharger avec Git

### macOS, Linux ou Windows PowerShell

```bash
git clone https://github.com/BAUMBILIA/smartgym-ai-2.0.git
cd smartgym-ai-2.0
```

Le dépôt étant privé, GitHub peut demander une authentification ou l’utilisation de GitHub Desktop/SSH.

## Installer et lancer

```bash
npm install
npm run dev
```

L’application est généralement disponible à l’adresse `http://localhost:3000`.

## Télécharger une archive ZIP

### macOS ou Linux

```bash
curl -L https://github.com/BAUMBILIA/smartgym-ai-2.0/archive/refs/heads/main.zip -o smartgym-ai-2.0.zip
unzip smartgym-ai-2.0.zip
cd smartgym-ai-2.0-main
npm install
npm run dev
```

### Windows PowerShell

```powershell
Invoke-WebRequest -Uri "https://github.com/BAUMBILIA/smartgym-ai-2.0/archive/refs/heads/main.zip" -OutFile "smartgym-ai-2.0.zip"
```

Après extraction :

```powershell
Set-Location smartgym-ai-2.0-main
npm install
npm run dev
```

## Mise à jour d’une copie Git existante

```bash
git pull origin main
npm install
npm run dev
```

## Créer une branche de travail

```bash
git checkout -b ma-nouvelle-fonction
git add .
git commit -m "Ajouter une nouvelle fonction"
git push -u origin ma-nouvelle-fonction
```
