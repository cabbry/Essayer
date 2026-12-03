# Gestion des défis par une équipe d'auteurs

Tout tient dans CloudKit (conteneur `iCloud.com.cabbry.essayer`, base
publique) : pas de serveur à nous. Les auteurs travaillent sur une page web
(GitHub Pages + CloudKit JS), se connectent avec leur compte Apple, et ne
peuvent écrire que si on leur a donné le rôle « Auteur ».

## Les types d'enregistrement

| Type | Contenu | Lecture | Écriture |
|---|---|---|---|
| `ChallengeText` | Le catalogue : `fr`, `en`, `kind` (`general`, `season`, `replacement`), `season` (`spring`…), `active` (0/1), `notes` | Auteur | Auteur |
| `Draft` | Le calendrier en préparation, un enregistrement par jour (nom `draft-2026-12-24`) : `day`, `fr`, `en`, `replacementFr`, `replacementEn` | Auteur | Auteur |
| `Day` | Le calendrier publié, un enregistrement par jour (nom `day-2026-12-24`), mêmes champs que `Draft` | Tout le monde | Auteur (publication de la nuit, ou la page pour un jour déjà public) |
| `Attempt` | Les essais anonymes (le compteur « X personnes ont essayé ») | Tout le monde | Utilisateurs iCloud (création) |
| `Dislike` | Les « Pas pour moi » anonymes (l'appli ne les lit pas) | Auteur, et chacun les siens | Utilisateurs iCloud (création) |
| `DisabledChallenge` | Défis retirés (ancien mécanisme, gardé pour la 1.0 et le mode secours) | Tout le monde | Auteur |
| `Author` | Demandes d'accès et liste des auteurs, une fiche par compte (nom `author-<identifiant>`) : `userRecordName`, `name`, `message`, `status` (`pending`, `active`, `removed`), `activeSince`, `lastSeen` | Auteur, et chacun sa fiche | Chacun sa fiche ; Auteur (refus, retrait de la liste) |
| `AuthorGrant` | La preuve du rôle, une fiche par auteur (nom `grant-<identifiant>`) : `userRecordName`, `confirmedAt` | Auteur | Auteur |

Le texte français reste l'identifiant d'un défi (dans `Attempt`, `Dislike` et
l'historique sur l'iPhone). Un `Day` recopie les textes au moment de la
publication : l'appli n'a qu'un enregistrement à lire par jour.

Index : `day` interrogeable et triable sur `Draft` et `Day`.

## Le secret des défis à venir

Seuls les `Day` sont lisibles par tous, et la publication n'en crée que pour
les **10 prochains jours**. Les brouillons (`Draft`) et le catalogue ne sont
lisibles qu'avec le rôle « Auteur » : le jeton d'API de la page web, qui est
public par nature, ne permet pas de les lire.

## La page des auteurs

Le dossier `authors/` (HTML, CSS et JavaScript, sans outil de construction),
publié sur https://cabbry.github.io/Essayer/ par le workflow
`authors-page.yml` à chaque changement du dossier.

- **Calendrier** : un mois par écran ; pour chaque jour, le défi, sa
  traduction, le remplacement et un état (Publié, Publié cette nuit, Prévu,
  Sans défi). Avertissements : défi repris à moins de 90 jours, anglais
  manquant, pas de remplacement, défi désactivé ou hors catalogue. On modifie
  les jours à partir de demain ; un jour déjà public est republié aussitôt.
- **Catalogue** : recherche, filtres, ajout et modification. Corriger le texte
  d'un défi peut mettre à jour les jours déjà prévus avec lui (à partir de
  demain).
- **Statistiques** : essais et « Pas pour moi » des 30 derniers jours, défis
  les plus essayés et les plus écartés.
- **Auteurs** : les demandes d'accès en attente (avec une pastille sur
  l'onglet), les auteurs et les accès retirés. Voir « Ajouter un auteur ».
- Un compte sans le rôle « Auteur » voit un formulaire de demande d'accès
  (nom, message) et son identifiant CloudKit.

Les enregistrements se font avec le `recordChangeTag` : si deux auteurs
modifient le même jour, le second est prévenu au lieu d'écraser le premier.

Jetons d'API (Tokens & Keys → API Tokens), un par environnement, dans
`authors/config.js` : connexion par « Post Message », origines autorisées
`cabbry.github.io` (Production) ou toutes (Développement, pour tester en
local). La page vise la Production ; `?env=development` dans l'adresse pour le
Développement. Pour la tester en local, n'importe quel serveur statique sur
`localhost` convient, mais la connexion Apple ne passe pas dans le navigateur
intégré de l'appli Claude : utiliser Chrome.

## La publication

Un workflow GitHub Actions (`publish-days.yml`) tourne chaque nuit. Avec une
clé serveur CloudKit (gardée dans les secrets GitHub), il copie les `Draft`
des 10 prochains jours vers des `Day`. Un jour sans brouillon n'est pas
publié : l'appli retombe alors sur ses listes intégrées.

La clé serveur agit au nom du compte iCloud qui l'a créée dans la console et
respecte les rôles : ce compte doit avoir le rôle « Auteur » (sinon la lecture
des `Draft` est refusée, `ACCESS_DENIED`). Une clé se crée par environnement
(Développement, Production), avec une paire de clés EC P-256 :

```sh
openssl ecparam -name prime256v1 -genkey -noout -out cle.pem
openssl ec -in cle.pem -pubout
```

La clé publique va dans la console (Tokens & Keys → Server-to-Server Keys),
la clé privée et l'identifiant de la clé dans les secrets GitHub
(`CLOUDKIT_PRIVATE_KEY`, `CLOUDKIT_KEY_ID` ; `CLOUDKIT_DEV_…` pour le
Développement). En local :

```sh
CLOUDKIT_KEY_ID=… CLOUDKIT_PRIVATE_KEY_FILE=cle.pem node tools/publish.mjs
```

`CLOUDKIT_ENVIRONMENT=production` pour viser la Production (Développement par
défaut).

## L'appli

- Elle télécharge les `Day` à partir d'aujourd'hui et les garde sur l'iPhone.
- Le défi d'un jour publié vient du `Day` ; sinon, des listes intégrées
  (`Challenges.swift`), qui restent la solution de secours.
- Les notifications restent programmées 30 jours à l'avance, mais une fois le
  calendrier en service, un jour sans `Day` n'a pas de notification : seuls
  les jours publiés (une dizaine) en ont une. Elles sont reprogrammées à
  chaque ouverture de l'appli et quand le calendrier change.

## Les rôles de sécurité

| Rôle | Droits |
|---|---|
| `_world` | Lecture : `Day`, `Attempt`, `DisabledChallenge` |
| `_icloud` | Création : `Attempt`, `Dislike`, `Author` (plus `DisabledChallenge`) |
| `_creator` | Lecture et écriture de ses propres fiches `Author`, `Dislike` |
| `Auteur` | Lecture, création, écriture : `ChallengeText`, `Draft`, `AuthorGrant` ; lecture et écriture : `Author` ; lecture du reste |

### Ajouter un auteur

Le droit lui-même, c'est le rôle « Auteur », et il ne se donne que dans la
console CloudKit (Apple ne permet pas de le faire par l'API). La page sert à
tout le reste :

1. La personne se connecte sur la page avec son compte Apple, saisit son nom
   et un mot, et clique sur « Demander l'accès ».
2. Dans l'onglet « Auteurs », la demande apparaît. « Ouvrir dans la console »
   ouvre directement sa fiche `Users` : dans « Security Roles », cocher
   « Auteur », puis « Save ». « Refuser » supprime la demande.
3. À sa connexion suivante, la page voit qu'elle a le rôle et la passe dans la
   liste des auteurs.

Pour retirer l'accès : même lien, décocher « Auteur », « Save », puis
« Retirer l'accès » dans la page. La personne passe dans « Accès retirés » et
peut redemander l'accès.

La liste se tient à jour d'elle-même, et on ne peut pas la falsifier :

- N'importe quel compte iCloud peut créer une fiche `Author` : elle ne prouve
  rien. Une fiche créée par un autre compte que celui qu'elle décrit est
  rangée dans « Fiches suspectes », à supprimer.
- À chaque connexion d'un compte qui a le rôle, la page écrit sa fiche
  `AuthorGrant` (« Rôle vérifié le … »). Seul un compte qui a le rôle peut
  écrire ce type : seuls les comptes qui en ont une sont listés comme auteurs.
  Un compte qui se déclare auteur sans en avoir est signalé comme suspect.
- Un auteur ajouté directement dans la console n'apparaît qu'après sa
  prochaine connexion.

## Le démarrage

Pour que rien ne change chez les utilisateurs le jour de la bascule, un script
remplit le catalogue avec les défis actuels et les brouillons des 12 prochains
mois avec la règle actuelle (un jour sur quatre un défi de saison, etc.). Les
auteurs n'ont plus qu'à retoucher des jours.

```sh
node tools/seed.mjs 365
```

Le script ne remplace jamais une fiche existante (CloudKit répond `CONFLICT`,
compté comme « déjà là ») : on peut le relancer sans risque.
