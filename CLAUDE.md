# Miratia

Application web personnelle de suivi d'habitudes gamifiée, pour un seul utilisateur.
Référence complète : docs/cahier-des-charges.md, à relire avant chaque étape.
En cas d'écart, la section « Décisions de cadrage » ci-dessous prévaut sur le cahier.
Si une règle manque ou reste ambiguë : poser la question, ne jamais trancher seul.

## Stack
- Next.js (App Router) en TypeScript : pages et logique serveur
- Tailwind CSS : style
- Supabase : base PostgreSQL et connexion
- Recharts : graphique du bilan
- Vitest : tests automatiques
- Git + GitHub : versionnage
- Vercel : déploiement automatique à chaque push sur main

Points techniques à garder en tête :
- Next.js 16 : Cache Components est activé, donc tout ce qui lit la session reste
  derrière <Suspense>. Lire node_modules/next/dist/docs avant d'écrire du code.
- Vercel : Production utilise miratia-prod, Preview utilise miratia-dev.
- Tout changement de schéma va dans le dépôt, et s'exécute dans les deux projets
  Supabase : d'abord miratia-dev, puis miratia-prod.

## Méthode de travail
- Une étape du plan à la fois, une branche Git par étape.
- Pour chaque étape, dans cet ordre :
  1. Expliquer ce que je vais faire et quels fichiers je touche.
  2. Attendre l'accord explicite de l'utilisateur.
  3. Coder.
  4. Dire précisément comment tester.
- Fusionner dans main seulement après accord, une fois l'étape testée.
- Passer à l'étape suivante seulement quand la précédente fonctionne en ligne.
- Ne rien ajouter que l'étape en cours ne demande pas.
- L'utilisateur est étudiant et veut comprendre : expliquer les choix simplement,
  sans jargon inutile, et définir tout terme technique nécessaire.
- Poser les questions une par une.

## Sécurité
- Connexion obligatoire sur toutes les pages sauf la page de connexion.
- RLS activée sur les six tables : profiles, tasks, daily_checks, day_closings,
  weekly_checks, weekly_reports. Chacun ne voit et ne modifie que ses lignes.
- Le schéma et les politiques RLS sont conservés dans un fichier SQL du projet.
- Les clés restent dans .env.local, listé dans .gitignore et jamais poussé.
  Les mêmes variables sont saisies dans les réglages Vercel.
- La clé anon peut aller côté navigateur. La clé service_role, jamais :
  aucun préfixe NEXT_PUBLIC_, aucun usage dans du code front.
- service_role sert uniquement côté serveur, pour appliquer le bilan, dans un
  fichier protégé contre tout import depuis le navigateur.
- Le navigateur ne peut pas écrire total_points ni weekly_reports. Le calcul du
  bilan et l'ajout des points se font côté serveur, en une seule opération.

## Dates
- Fuseau Indian/Mauritius pour toutes les dates. Une journée va de minuit à minuit.
- Une seule fonction utilitaire donne la date du jour : getToday() dans lib/dates.
  Elle s'appuie sur getNow() (même fichier), seul point de lecture de l'horloge,
  utilisé aussi pour les horodatages comme tasks.created_at.
- Toute date métier en dépend, y compris le début de semaine (lundi).
- Interdit dans la logique métier : new Date() direct, ou now() en base.
- Raison : pouvoir simuler une date à l'étape 9, seulement en développement.

## Calcul du bilan
- Fonction pure : elle reçoit les données en entrée et renvoie le résultat.
  Elle ne lit ni la base, ni l'heure.
- Couverte par des tests automatiques. Cas obligatoires :
  - l'exemple du cahier : 22/28 et 5/8 doivent donner 74 ;
  - semaine parfaite = 100, quel que soit le nombre de tâches ;
  - catégorie vide, deux catégories vides ;
  - tâches ajoutées, archivées ou repondérées en cours de semaine ;
  - jours non clôturés, première semaine incomplète ;
  - arrondi d'un score en x,5.
- Tout changement de règle de calcul commence par un test.

## Hors périmètre V1
Ne rien proposer de cette liste :
- notifications le matin et le soir ;
- résumé de la semaine rédigé par une IA ;
- historique sur plusieurs semaines et graphiques d'évolution ;
- tâches différentes selon le jour, tâches ponctuelles ;
- rattrapage au-delà de la veille ;
- plusieurs utilisateurs, classement, partage ;
- application mobile native.

## Décisions de cadrage

### Tâches
1. Une tâche hebdo archivée avant la clôture du dimanche sort du calcul, en haut
   comme en bas de la fraction, même si elle était cochée.
2. Une tâche hebdo active à la clôture du dimanche compte pour cette semaine,
   même si elle a été créée le jour même.
3. Une journée clôturée est figée. Une modification faite après la clôture
   s'applique à partir du lendemain ; faite avant, elle s'applique le jour même.
4. Tant qu'un rattrapage ou un bilan est en attente, aucune autre page n'est
   accessible : il faut le faire ou le passer.
5. Un jour jamais clôturé est enregistré comme raté dès la prochaine ouverture,
   avant toute modification possible, et non au moment du bilan.
6. Le type d'une tâche est fixé à la création.
7. Une tâche archivée ne se restaure pas : on en crée une nouvelle.
25. La description d'une tâche fait au plus 200 caractères, vérifié dans l'appli
    et en base.

### Parcours
8. On coche uniquement sur l'écran de clôture. Le dashboard ne fait qu'afficher.
9. Une clôture est définitive. Le dimanche, une confirmation prévient que le bilan
   va être calculé.
10. L'hebdo s'affiche d'office le dimanche et lors du rattrapage du dimanche.
    Les autres jours, elle reste sur demande.
11. Passer le rappel rend ratées les quotidiennes de la veille. Les tâches hebdo
    déjà cochées restent acquises.
12. Si un bilan et un rattrapage sont en attente : bilan, puis rattrapage, puis
    quêtes du jour.
13. Une semaine sans aucune clôture n'a pas de bilan.
14. S'il n'y avait rien à cocher la veille, pas de rappel : la journée se clôture
    toute seule.

### Bilan
15. Si une catégorie est vide, l'autre est notée sur 100. Si les deux sont vides,
    la semaine vaut 0.
16. Le tableau du bilan affiche les jours réussis sur les jours comptés (ex. 4/5),
    et inclut les tâches archivées en cours de semaine.
17. Le dashboard garde un lien « Dernier bilan », vers le dernier uniquement.
18. Un score en x,5 s'arrondit au-dessus (72,5 donne 73).
19. Dans le résumé, en cas d'égalité, on cite le premier jour ou la première tâche.
    Si aucune tâche n'est ratée, la phrase « tâche la plus ratée » disparaît.

### Technique
20. Connexion par e-mail et mot de passe. Inscriptions fermées dès le début : le
    compte se crée dans l'interface Supabase. Le nom affiché est demandé à la
    première connexion.
21. Le navigateur ne peut pas écrire les points ni les bilans.
22. Deux projets Supabase : un pour la production, un pour le développement,
    créés avec le même fichier SQL. La date simulée ne touche que le second.
23. La règle RLS de profiles est id = auth.uid().
24. Dans weekly_checks, le poids reste vide jusqu'au dimanche. À la clôture du
    dimanche, chaque tâche hebdo active reçoit son poids, et une tâche non cochée
    reçoit une ligne done = false.

### Apparence
26. Thème sombre uniquement, piste Verre : fond flou, panneaux en verre
    dépoli, texte blanc brillant, police Sora.
27. L'écran du bilan commence par le score et la barre de niveau, puis le
    détail (catégories et graphique, tableau, hebdo, résumé). Cela remplace
    l'ordre du cahier.
28. L'accueil animé se joue une seule fois, juste après une connexion réussie,
    seulement si le nom est connu et que rien n'est en attente. Sinon, on va
    directement au bilan ou au rattrapage.
29. Pour que le dashboard apparaisse au plus tard à 3,5 s, l'écart entre les
    lettres du prénom est de min(50, 550 / nombre de lettres) ms.

## État d'avancement
À mettre à jour à la fin de chaque étape.
- [x] 0. Cadrage
- [x] 1. Projet Next.js + Tailwind, GitHub, Vercel (page « Bonjour Miratia »)
- [x] 2. Supabase : six tables, RLS, connexion par e-mail
- [x] 3. Gestion des tâches : créer, modifier, archiver
- [x] 4. Dashboard : profil, niveau, progression, quêtes
- [x] 5. Clôture du soir
- [x] 6. Rattrapage de la veille
- [x] 7. Tâches hebdo
- [x] 8. Bilan du dimanche
- [x] 9. Test complet d'une semaine avec date simulée
- [x] 10. Apparence « Verre »
- [x] 11. Accueil animé
- [x] 12. Indicateur d'attente
- [ ] 13. Installable sur Android
