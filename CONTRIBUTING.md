# Guide de contribution - SmartGym AI

Ce document explique comment l'équipe travaille sur le dépôt. Objectif : un `main` toujours propre et fonctionnel.

## Règle d'or
**Personne ne pousse directement sur `main`.** Tout passe par une Pull Request (PR) relue par au moins une autre personne.

## Workflow en 6 étapes
1. **Prendre une tâche** : choisir une Issue dans le Kanban (colonne *To do*), se l'assigner, la passer en *In progress*.
2. **Créer une branche** depuis `main` à jour :
   ```bash
   git checkout main
   git pull
   git checkout -b feature/nom-court
   ```
3. **Travailler et committer** avec des messages clairs (voir ci-dessous).
4. **Pousser et ouvrir une PR** :
   ```bash
   git push -u origin feature/nom-court
   ```
   Puis sur GitHub : *Compare & pull request*. Lier l'Issue avec `Closes #numéro`.
5. **Revue** : un relecteur vérifie le code, teste, commente ou approuve. La tâche passe en *In review*.
6. **Merge** : après approbation, *Squash and merge*, puis suppression de la branche. L'Issue passe en *Done*.

## Nommage des branches
| Préfixe | Usage | Exemple |
|---|---|---|
| `feature/` | nouvelle fonctionnalité | `feature/compteur-repetitions` |
| `fix/` | correction de bug | `fix/camera-mobile` |
| `docs/` | documentation | `docs/readme-installation` |
| `chore/` | maintenance, config | `chore/nettoyage-lockfile` |

## Messages de commit
Format : `type: description courte au présent`

- `feat: ajoute le mode nuit`
- `fix: corrige le comptage des squats`
- `docs: met à jour le README`
- `chore: supprime bun.lock`

## Avant d'ouvrir une PR
- [ ] `npm install` puis `npm run build` passent sans erreur
- [ ] L'application se lance (`npm run dev`) et la fonctionnalité marche
- [ ] Aucun secret (`.env`, clé API) dans les fichiers
- [ ] La PR est liée à une Issue

## Versions
- `v0.x.0` : fin de chaque sprint
- `v1.0.0` : version du rendu final
Les releases sont créées par le pilote GitHub de l'équipe.

## Rôles
| Membre | Rôle |
|---|---|
| John | Développement de l'application |
| (à compléter) | Pilotage GitHub, démo et coordination sprint |
| Christian | (à compléter) |
| Yahya | (à compléter) |
| Aliou Saou | (à compléter) |
