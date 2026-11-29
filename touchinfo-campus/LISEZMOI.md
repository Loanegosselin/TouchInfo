# TouchInfo Campus

Prototype d'un LMS lisible au toucher et à la voix. La page simule un DotPad (grille de 60 × 40 points) et peut envoyer chaque écran en Bluetooth Low Energy vers un appareil, par exemple un DotPad simulé dans l'appli BlueS sur iPad.

## Contenu du dossier

| Fichier | Rôle |
|---|---|
| `index.html` | La page : arbre de cours, vues LMS, plan du campus, simulateur DotPad |
| `css/style.css` | Styles (thème clair et sombre) |
| `js/app.js` | Toute la logique : données d'exemple, pictogrammes tactiles, itinéraires, audio, Bluetooth |
| `LISEZMOI.md` | Ce guide |

Aucune installation n'est nécessaire pour la page elle-même.

## 1. Lancer la page sur l'ordinateur

Le Bluetooth du navigateur (Web Bluetooth) ne fonctionne que dans **Chrome ou Edge**, et sur une adresse sécurisée. `localhost` compte comme sécurisé. Safari et Firefox ne fonctionnent pas.

1. Décompressez le zip.
2. Ouvrez un terminal dans le dossier `touchinfo-campus`.
3. Lancez un petit serveur local :
   - avec Python : `python3 -m http.server 8000`
   - ou avec Node : `npx serve -l 8000`
4. Ouvrez `http://localhost:8000` dans Chrome ou Edge.

Sans le Bluetooth, la page marche déjà : double-clic sur `index.html` suffit pour le simulateur, l'audio et le plan.

## 2. Connecter l'iPad avec BlueS

Principe : **l'iPad joue le rôle du DotPad** et **l'ordinateur envoie les écrans**. L'iPad ne peut pas faire les deux à la fois, il faut donc deux appareils.

Je n'ai pas accès à l'interface de BlueS. Les noms de boutons ci-dessous peuvent différer légèrement, l'idée reste la même.

### Sur l'iPad (BlueS)

1. Activez le Bluetooth de l'iPad.
2. Ouvrez BlueS et lancez un **appareil simulé** (mode périphérique, « peripheral » ou « server »).
3. Configurez ce service :
   - Service : `49535343-FE7D-4AE5-8FA9-9FAFD205E455`
   - Caractéristique de réception : une caractéristique avec la propriété **Write** (ou **Write Without Response**). L'UUID `49535343-1E4D-4BD9-BA61-23C647249616` est souvent en lecture seule. Si BlueS vous permet d'en ajouter une, utilisez `49535343-8841-43F4-A8D4-ECBE34729BB3`.
4. Démarrez la **publicité** (advertising) pour que l'appareil soit visible.
5. **Laissez BlueS ouvert au premier plan** pendant les essais. iOS arrête généralement la publicité d'une appli en arrière-plan.

### Sur l'ordinateur (la page)

1. Ouvrez la page (étape 1).
2. Dans la colonne de droite, dépliez **Connexion Bluetooth**.
3. Vérifiez les deux UUID, déjà remplis. Gardez le format **Grille lisible 60×40**.
4. Cliquez sur **Connecter**, puis choisissez l'iPad dans la fenêtre du navigateur.
5. Le bandeau en haut passe à **Connecté · nom de l'appareil**.
6. Cliquez sur **Envoyer l'écran**, puis naviguez : boutons 1 à 4, flèches, ou clic sur une ligne. Chaque écran est renvoyé automatiquement.

### Ce que vous devriez voir dans BlueS

Une ligne de titre, puis 40 lignes de 60 caractères :

```
== Prochain cours ==
............................................................
..############......##....##..##..........######..######....
..#.....#....#....####....##..##....##....##..##..##..##....
...
```

`#` est un point levé, `.` un point abaissé. C'est la même image que sur le simulateur. Un écran fait environ 2,4 ko, envoyé par morceaux de 20 octets : comptez quelques secondes. Le format **Texte court** est presque instantané.

## 3. Si ça ne marche pas

| Problème | À essayer |
|---|---|
| L'iPad n'apparaît pas dans la liste | Publicité démarrée dans BlueS, BlueS au premier plan, Bluetooth actif sur les deux appareils, iPad proche de l'ordinateur |
| « Web Bluetooth n'est pas disponible » | Utilisez Chrome ou Edge, et ouvrez la page via `http://localhost:8000` |
| « Le Bluetooth est bloqué dans cette fenêtre » | Ouvrez la page dans un onglet normal, pas dans un aperçu intégré |
| « Cette caractéristique n'accepte pas l'écriture » | Dans BlueS, ajoutez une caractéristique avec la propriété Write |
| « Connecté, mais sans UUID… » | Remplissez les deux champs UUID, puis reconnectez |
| Rien ne s'affiche dans BlueS | Essayez le format **Texte court**, puis regardez si BlueS montre le journal, les valeurs reçues ou l'hexadécimal |
| Linux | Chrome doit pouvoir accéder au Bluetooth du système. Si besoin, activez Web Bluetooth dans `chrome://flags` |

## 4. Passer au vrai DotPad

Les UUID ci-dessus décrivent un canal série générique. Un vrai DotPad attend très probablement les commandes de son SDK, pas un tableau de bits brut.

Dans `js/app.js`, cherchez la fonction `encodeFrame`. C'est le seul endroit à remplacer par l'encodage du SDK. Le reste (navigation, pictogrammes, audio, itinéraires) ne change pas. Vérifiez aussi dans la documentation du fabricant la taille réelle de la grille : la page suppose 60 × 40 points (constantes `W` et `H`).

## 5. Où modifier quoi

| Je veux… | Où |
|---|---|
| Changer les cours, devoirs, annonces, horaires | `js/app.js`, section « Example data » (`C`, `EVENTS`, `ASGS`, `ANNS`, `MATS`) |
| Changer l'heure de démonstration | `NOW` dans la même section |
| Dessiner un nouveau pictogramme | `ICONS` dans `js/app.js` (grille de 12 × 12 points) |
| Remplacer le plan du campus | `BUILDINGS` et `NODEPOS` dans `js/app.js` (1 unité = 5 m) |
| Brancher un vrai LMS | Remplacer les tableaux d'exemple par des appels à son API |

Les éléments ajoutés dans l'arborescence sont gardés dans le navigateur (`localStorage`), uniquement sur cet appareil.
