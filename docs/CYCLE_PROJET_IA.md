# Cycle d'un projet d'IA - appliqué à SmartGym AI

Le cycle n'est pas linéaire : après l'évaluation, on revient souvent aux données ou au modèle.

## 1. Objectifs
- **Problème** : aider les abonnés et coachs de salles de sport au Maroc à suivre la qualité et le nombre de répétitions.
- **Décision à améliorer** : corriger la posture et suivre la progression.
- **Indicateurs métier** : abonnés actifs, rétention à trois mois.

## 2. Collecte des données
- Jeux de données publics : RepCount, données Mendeley (voir `data/README.md`).
- Vérifier source, licence et qualité des annotations.
- Données de l'application : aucune image n'est envoyée à un serveur (analyse locale).

## 3. Prétraitement
- Extraction des images des vidéos.
- Estimation de pose : points du squelette (MediaPipe Pose Landmarker).
- Calcul des angles articulaires (genoux, coudes, hanches...).
- Nettoyage : suppression des images où la pose n'est pas détectée, lissage du signal.

## 4. Modélisation
- Estimation de pose avec un modèle pré-entraîné.
- Comptage des répétitions : détection des cycles (montée et descente) sur les angles.
- Règles de posture : seuils d'angles par exercice.

## 5. Évaluation
- **Comptage** : MAE (erreur absolue moyenne entre répétitions comptées et réelles).
- **Pose** : taux de détection de pose exploitable.
- Test sur des vidéos non utilisées pour régler les seuils.

## 6. Déploiement
- Application web React compilée avec Vite et publiée sur GitHub Pages.
- Analyse dans le navigateur, sans backend.
- Suivi : retours des utilisateurs, amélioration continue.

## 7. Outils d'équipe
- Code : GitHub (branches, Pull Requests, revues) - voir `CONTRIBUTING.md`
- Suivi des tâches : tableau Kanban GitHub Projects
- Références : Zotero. Article : Overleaf.
