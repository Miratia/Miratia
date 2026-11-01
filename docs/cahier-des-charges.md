# Miratia — Cahier des charges V1

Nov 1, 2026 · @Miratia

## Le projet

Miratia est une application web personnelle de suivi d'habitudes, gamifiée comme le « système » de Solo Leveling. Chaque jour, elle affiche mes tâches quotidiennes et me fait cocher ce que j'ai accompli. Chaque dimanche soir, elle calcule un bilan sur 100 points qui me fait monter de niveau.

La V1 vise un seul utilisateur (moi), sur navigateur, sans notifications. Une semaine parfaite donne toujours 100 points, quel que soit le nombre de tâches.

Ce document sert de référence à donner à l'IA avant chaque étape de développement. Les règles marquées **(hypothèse)** ont été ajoutées pour couvrir des cas non précisés et peuvent être modifiées.

## Stack technique

Une stack courante et bien connue des IA, pour limiter les surprises.

| Couche | Outil | Rôle |
| --- | --- | --- |
| Front + back | Next.js (App Router) | Pages, et logique serveur via Server Actions ou routes API |
| Style | Tailwind CSS | Mise en page rapide |
| Base de données | Supabase (PostgreSQL) | Stockage des tâches, coches, bilans |
| Connexion | Supabase Auth | Connexion par e-mail |
| Graphique | Recharts | Visuel du bilan de la semaine |
| Versionnage | Git + GitHub | Un commit par étape qui fonctionne, une branche par fonctionnalité |
| Hébergement | Vercel | Déploiement automatique à chaque push sur `main` |

Toutes les dates sont calculées dans le fuseau horaire Indian/Mauritius (UTC+4). Une « journée » va de minuit à minuit, heure de Maurice. **(hypothèse)**

## Fonctionnalités

### Gestion des tâches

Deux catégories de tâches, toutes deux récurrentes et fixes :

- **Quotidiennes** : les mêmes chaque jour, à accomplir chaque jour.
- **Hebdomadaires** : les mêmes chaque semaine, à accomplir une fois entre lundi et dimanche.

Chaque tâche a trois champs :

| Champ | Type | Règle |
| --- | --- | --- |
| Nom | texte | obligatoire, 60 caractères max |
| Description | texte | facultative, une ou deux phrases |
| Poids | nombre entier | obligatoire, minimum 1 ; indique l'importance relative de la tâche |

On peut créer, modifier et archiver une tâche. Une tâche archivée disparaît des listes mais reste dans l'historique, pour que les anciens bilans restent justes. Une modification prend effet le jour même. **(hypothèse)**

### Dashboard

La page d'accueil après connexion affiche :

- le **profil** : nom, niveau actuel, barre de progression vers le niveau suivant (ex. 73 / 100) ;
- les **quêtes du jour** : la liste des tâches quotidiennes avec leur état du jour ;
- les **quêtes de la semaine** : la liste des tâches hebdo avec leur état de la semaine en cours ;
- un bouton **« Clôturer ma journée »** qui lance le bilan du soir ;
- un lien vers la page de gestion des tâches.

Au premier lancement, les listes sont vides : le dashboard invite à créer ses premières tâches.

## Parcours quotidien

Chaque jour passe par deux moments : l'ouverture de l'appli (le matin) et la clôture de la journée (le soir). Le dimanche, la clôture enchaîne sur le bilan de la semaine.

**Le matin, à l'ouverture de l'appli :**

1. La veille est-elle clôturée ? Si non : rattraper la veille (même écran que la clôture du soir).
2. Afficher les quêtes du jour.
3. Voir la semaine ? Si oui : afficher les tâches hebdo.

**Le soir, bouton « Clôturer ma journée » :**

1. Cocher les quêtes du jour.
2. Voir la semaine ? Si oui : cocher les tâches hebdo.
3. Est-ce dimanche ? Si non : journée clôturée. Si oui : bilan de la semaine, avec points et niveau.

Règles :

- **Rattrapage** : si la veille n'a pas été clôturée, Miratia demande de la clôturer avant d'afficher les quêtes du jour, avec le même écran que le soir. Si je passe ce rappel, la veille est clôturée avec toutes ses tâches ratées.
- **Une seule chance** : une journée plus ancienne que la veille, jamais clôturée, compte comme ratée.
- **Coches** : une tâche non cochée à la clôture compte comme ratée. Une tâche hebdo cochée reste acquise jusqu'au dimanche, mais peut être décochée en cas d'erreur.
- **Dimanche oublié** : le rattrapage du lundi matin clôture le dimanche, puis affiche le bilan de la semaine passée avant les quêtes du lundi. Si ce rattrapage est aussi manqué, le bilan est calculé à la prochaine ouverture, avec le dimanche raté. **(hypothèse)**
- **Heure** : le bouton « Clôturer ma journée » est disponible à toute heure ; l'appli ne détecte pas le matin ou le soir. **(hypothèse)**

## Bilan de la semaine et points

Une semaine parfaite vaut exactement 100 points : 70 pour les tâches quotidiennes, 30 pour les tâches hebdomadaires. Ce partage 70/30 est fixe : il ne dépend ni du nombre de tâches ni de leurs poids. Les poids ne servent qu'à répartir les points entre les tâches d'une même catégorie.

### Formule

```latex
\text{score}_{\text{quotidien}} = 70 \times \frac{\sum \text{poids des tâches quotidiennes cochées sur la semaine}}{\sum \text{poids enregistrés à chaque clôture de la semaine}}
```

```latex
\text{score}_{\text{hebdo}} = 30 \times \frac{\sum \text{poids des tâches hebdo cochées}}{\sum \text{poids des tâches hebdo actives à la clôture du dimanche}}
```

À chaque clôture, Miratia enregistre une ligne par tâche quotidienne active, cochée ou non, avec le poids de la tâche ce jour-là. Le dénominateur suit donc les tâches ajoutées, archivées ou dont le poids change en cours de semaine. Les journées jamais clôturées sont complétées au moment du bilan avec les tâches actives, toutes ratées.

Pour l'hebdo, on prend les tâches hebdo actives à la clôture du dimanche, avec leur poids à ce moment-là.

Score de la semaine = arrondi à l'entier de (score quotidien + score hebdo), entre 0 et 100.

### Exemple

3 tâches quotidiennes de poids 2, 1 et 1 (maximum 4 par jour, 28 sur la semaine) et 2 tâches hebdo de poids 5 et 3 (maximum 8).

| Catégorie | Obtenu | Calcul | Points |
| --- | --- | --- | --- |
| Quotidien | 22 / 28 | 70 × 22 / 28 | 55 |
| Hebdo | 5 / 8 | 30 × 5 / 8 | 18,75 |
| **Total** |  | arrondi de 73,75 | **74** |

### Cas particuliers

- Une catégorie vide (aucune tâche hebdo, par exemple) : l'autre catégorie vaut 100 points. Si les deux sont vides, la semaine vaut 0 point. **(hypothèse)**
- Première semaine commencée en cours de route : les jours avant la création du compte n'ont aucune clôture, donc ils ne comptent pas dans le dénominateur. **(hypothèse)**
- Le bilan d'une semaine n'est appliqué qu'une seule fois : il est enregistré, et un second calcul pour la même semaine est refusé.

### Niveaux

- 100 points cumulés = un niveau. On stocke seulement le total de points.
- Niveau = partie entière de (total ÷ 100) + 1 ; progression = total modulo 100.
- Les points restants sont conservés : 73 points cette semaine + 40 la suivante = un niveau gagné et 13 points vers le suivant.

### Écran du bilan

Après la clôture du dimanche, Miratia affiche « Voyons le bilan de ta semaine », puis :

- un graphique en barres : le nombre de tâches quotidiennes réussies pour chaque jour, du lundi au dimanche ;
- un tableau des tâches quotidiennes : pour chacune, le nombre de jours réussis sur 7 ;
- la liste des tâches hebdo réussies et ratées ;
- un résumé en une ou deux phrases générées à partir de modèles (meilleur jour, tâche la plus régulière, tâche la plus ratée) ;
- les points gagnés, puis l'animation de la barre de niveau, et « Niveau supérieur ! » si le cap des 100 est franchi.

## Modèle de données

Six tables dans Supabase. Chaque table porte un `user_id` pour la sécurité, même s'il n'y a qu'un utilisateur.

| Table | Colonnes | Contrainte |
| --- | --- | --- |
| `profiles` | `id` (= utilisateur Supabase), `display_name`, `total_points`, `created_at` | une ligne par utilisateur |
| `tasks` | `id`, `user_id`, `name`, `description`, `weight`, `type` (`daily` ou `weekly`), `active`, `created_at` | `weight` ≥ 1 |
| `daily_checks` | `id`, `user_id`, `task_id`, `date`, `done`, `weight` (poids de la tâche ce jour-là) | unique (`task_id`, `date`) ; une ligne par tâche quotidienne active à chaque clôture, cochée ou non |
| `day_closings` | `id`, `user_id`, `date`, `closed_at` | unique (`user_id`, `date`) ; sert à savoir si une journée a été clôturée |
| `weekly_checks` | `id`, `user_id`, `task_id`, `week_start` (le lundi), `done`, `weight` (poids à la clôture du dimanche) | unique (`task_id`, `week_start`) |
| `weekly_reports` | `id`, `user_id`, `week_start`, `daily_score`, `weekly_score`, `total_score`, `details` (JSON), `created_at` | unique (`user_id`, `week_start`) : un seul bilan par semaine |

Le calcul du bilan et l'ajout des points au profil se font côté serveur, en une seule opération, jamais dans le navigateur.

## Sécurité

L'application est en ligne : sans ces règles, n'importe qui ayant le lien pourrait lire ou modifier les données.

- Connexion obligatoire (Supabase Auth) pour toute page sauf la page de connexion.
- RLS activée sur les six tables, avec une politique « chaque utilisateur ne voit et ne modifie que ses lignes » (`user_id = auth.uid()`).
- Clés dans `.env.local`, fichier listé dans `.gitignore` et jamais poussé sur GitHub. Les mêmes variables sont saisies dans les réglages Vercel.
- La clé `anon` peut être utilisée côté navigateur. La clé `service_role` ne doit jamais apparaître dans le code front.

## Hors périmètre V1

Ces idées sont gardées pour plus tard. Si l'IA propose de les ajouter pendant la V1, on refuse.

- Notifications le matin et le soir (nécessite des tâches planifiées côté serveur).
- Résumé de la semaine rédigé par une IA.
- Historique sur plusieurs semaines et graphiques d'évolution.
- Tâches différentes selon le jour, tâches ponctuelles.
- Rattrapage au-delà de la veille.
- Plusieurs utilisateurs, classement, partage.
- Application mobile native.

## Plan de développement

Une étape = une branche Git, testée à la main, puis fusionnée dans `main`. On ne passe à l'étape suivante que quand la précédente fonctionne en ligne.

- [ ] 1. Créer le projet Next.js + Tailwind, le pousser sur GitHub, le déployer sur Vercel (une page « Bonjour Miratia »).
- [ ] 2. Créer le projet Supabase, les six tables et les politiques RLS (fichier SQL conservé dans le projet), brancher la connexion par e-mail.
- [ ] 3. Page de gestion des tâches : créer, modifier, archiver.
- [ ] 4. Dashboard : profil, niveau, barre de progression, quêtes du jour et de la semaine.
- [ ] 5. Clôture du soir : cocher les tâches du jour, enregistrer la journée comme clôturée.
- [ ] 6. Rattrapage : à l'ouverture, proposer de clôturer la veille si elle ne l'a pas été.
- [ ] 7. Tâches hebdo : les afficher sur demande le matin, les cocher sur demande le soir.
- [ ] 8. Bilan du dimanche : calcul côté serveur, enregistrement, écran du bilan, ajout des points au profil.
- [ ] 9. Test complet d'une semaine avec une « date simulée », disponible seulement en développement, pour ne pas attendre sept jours.
