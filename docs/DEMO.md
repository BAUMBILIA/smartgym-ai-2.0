# Support de démo - SmartGym AI

**URL de la démo :** https://baumbilia.github.io/smartgym-ai-2.0/
**Durée visée :** 5 minutes

## Avant la démo (checklist)
- [ ] Ouvrir l'URL sur ordinateur ET sur téléphone
- [ ] Autoriser la caméra dans le navigateur
- [ ] Bonne lumière, corps entier visible
- [ ] Volume activé (voix du coach)
- [ ] Vidéo de secours enregistrée (si la caméra plante)
- [ ] Captures d'écran prêtes dans `docs/captures/`

## Déroulé
| Étape | Durée | Ce qu'on montre | Ce qu'on dit |
|---|---|---|---|
| 1. Ouverture | 30 s | Animation du logo, accès à l'app | Identité visuelle, application responsive |
| 2. Analyse caméra | 1 min 30 | Démarrer l'analyse, squelette détecté | Détection de posture avec MediaPipe, dans le navigateur |
| 3. Répétitions | 1 min | Faire quelques répétitions, compteur | Comptage automatique via les angles articulaires |
| 4. Coach en direct | 30 s | Conseils affichés et vocaux | Voix en français (Web Speech API) |
| 5. Bibliothèque et stats | 1 min | Exercices, guide technique, statistiques | Suivi de progression |
| 6. Mode nuit et mobile | 30 s | Bascule jour/nuit, version téléphone | Interface adaptative |

## Points clés à retenir
1. Analyse **100 % locale** : aucune image envoyée à un serveur
2. Stack : React, TypeScript, Vite, Tailwind, MediaPipe
3. Application déployée sur GitHub Pages
4. Organisation d'équipe visible : branches, PR, Kanban, releases

## Intégration des données (à compléter avec l'équipe)
- Source de données : 
- Qui l'intègre : 
- État : 

## Plan B
Si la caméra ne fonctionne pas : montrer la vidéo de secours, puis les captures.
