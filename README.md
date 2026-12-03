# API – Lieux accessibles aux personnes en situation de handicap
Projet tutoré – partie **Back-end / API**

## Technologies
Python + Flask, base **SQLite**, réponses en JSON.

## Choix de la base : SQLite
- Rien à installer (inclus dans Python), la base est un simple fichier `accessibilite.db`.
- Largement suffisant pour notre volume de lieux (2 411 établissements pour Montpellier : l'import prend moins d'une seconde)
  et pour un site qui fait surtout de la lecture (recherche).
- MySQL serait utile seulement si le site était mis en ligne avec beaucoup d'ajouts simultanés.
  Dans ce cas, le passage demanderait surtout de changer `connexion()` dans `database.py`
  et `AUTOINCREMENT` → `AUTO_INCREMENT` dans `schema.sql`.

## Base de données
7 tables, comme dans le schéma du compte rendu : `categorie`, `handicap`, `critere`,
`lieu`, `lieu_critere`, `utilisateur`, `contribution`
(script de création : `schema.sql`, données de test : `seed.sql`).
Les tables `utilisateur` et `contribution` sont créées mais pas encore utilisées.

La table `lieu` contient aussi `source`, `id_source` et `url_source` pour savoir d'où vient
chaque lieu (Acceslibre, saisie manuelle, données de test). Un index unique sur `(source, id_source)`
empêche d'importer deux fois le même lieu Acceslibre.

## Routes

| Méthode | Route | Rôle | État |
|---|---|---|---|
| GET | `/lieux` | Liste filtrable (ville, catégorie, handicap) et paginée (`?page=`) | Fait |
| GET | `/lieux/{id}` | Détail d'un lieu | Fait |
| POST | `/lieux` | Ajout d'un lieu | Fait |
| GET | `/categories` | Liste des catégories : `{"total": n, "categories": [...]}` | Fait |
| GET | `/handicaps` | Liste des types de handicap : `{"total": n, "handicaps": [...]}` | Fait |

Exemples :
```
/lieux                                                   → tous les lieux, page 1
/lieux?page=2                                            → page 2
/lieux?ville=Montpellier                                 → lieux de Montpellier
/lieux?handicap=Auditif                                  → lieux avec des critères pour le handicap auditif
/lieux?ville=Montpellier&categorie=Pharmacie&handicap=Moteur&page=2   → filtres combinés + page 2
/lieux/1                                                 → détail du lieu n°1 (avec ses critères et sa source)
```
Les filtres ne tiennent pas compte des majuscules / minuscules.

CORS : le front lancé avec Live Server (`http://127.0.0.1:5500` ou `http://localhost:5500`) peut appeler l'API (réglage repris de la version déjà sur `dev`).

### Pagination
`GET /lieux` renvoie **20 lieux par page** (`LIEUX_PAR_PAGE` dans `config.py`). Sans `?page=`, c'est la page 1.
```json
{ "total": 110, "page": 1, "pages": 6, "par_page": 20, "lieux": [ ... ] }
```
`total` = nombre de lieux qui correspondent aux filtres (toutes pages confondues). Les lieux sont triés par nom,
puis par id, donc un lieu n'apparaît jamais sur deux pages. Aucun résultat : `total: 0`, `pages: 0`, `lieux: []`.

### Ajout d'un lieu (`POST /lieux`, corps JSON)
```json
{
  "nom": "Médiathèque Jean Macé", "adresse": "3 rue Jean Macé",
  "ville": "Lyon", "code_postal": "69007", "categorie": "Loisirs",
  "latitude": 45.75, "longitude": 4.84, "description": "facultatif",
  "criteres": [{"id_critere": 1, "precision": "Entrée côté parking"}, 7]
}
```
Obligatoires : `nom`, `adresse`, `ville`, `code_postal` (5 chiffres), `categorie` (catégorie existante).
Réponse `201` avec le lieu créé.

## Gestion des erreurs
Toutes les erreurs sont renvoyées en JSON : `{"erreur": "message"}` (jamais de page HTML).

| Cas | Code | Exemple |
|---|---|---|
| Lieu introuvable | 404 | `/lieux/999` |
| Page inexistante | 404 | `/lieux?page=500` (la réponse donne le nombre de pages) |
| Route inconnue | 404 | `/nimportequoi` |
| Identifiant invalide | 400 | `/lieux/abc` |
| Filtre invalide (filtre inconnu) | 400 | `/lieux?couleur=bleu` |
| Filtre invalide (valeur inconnue) | 400 | `/lieux?handicap=Mental` (la réponse donne les valeurs possibles) |
| Filtre invalide (vide) | 400 | `/lieux?ville=` |
| Page invalide | 400 | `/lieux?page=0`, `/lieux?page=abc` |
| Données d'ajout invalides | 400 | détail par champ dans `champs` |
| Méthode non autorisée | 405 | `DELETE /lieux` |
| Erreur interne | 500 | message générique (le détail est dans la console du serveur) |

## Données réelles : import Acceslibre
`import_acceslibre.py` remplit la base avec de vrais lieux (source : Acceslibre).

**Option 1 – fichier open data (sans clé)** : fichier `.xlsx` ou `.csv` aux colonnes Acceslibre
(ex. `Ville_Montpellier.xlsx`, ou le CSV « Accessibilité des ERP » de https://www.data.gouv.fr/datasets/acceslibre/) :
```bash
python import_acceslibre.py --fichier Ville_Montpellier.xlsx
python import_acceslibre.py --fichier acceslibre.csv --ville Paris --max 500
```
**Option 2 – API (clé à demander sur https://acceslibre.beta.gouv.fr/api/docs/)** :
```bash
export ACCESLIBRE_API_KEY="votre_cle"      # Windows : set ACCESLIBRE_API_KEY=votre_cle
python import_acceslibre.py --api --ville Lyon --max 200
```
- Tous les lieux sont importés (`--max` : limite facultative ; `--ignorer-sans-critere` : ne garder que les lieux
  avec au moins un critère d'accessibilité renseigné).
- **Relancer l'import met à jour les lieux au lieu de les dupliquer** (l'uuid Acceslibre sert d'identifiant).
- L'import se fait en une seule transaction : en cas d'erreur, rien n'est importé à moitié.

Résultat avec `Ville_Montpellier.xlsx` :
```
1er import      : 2 411 ajoutés, 0 mis à jour
2e import       : 0 ajouté, 2 411 mis à jour  → 2 411 lieux Acceslibre en base, aucun doublon d'identifiant
```
Remarque : 3 établissements apparaissent deux fois dans le fichier d'origine avec deux uuid différents
(deux fiches Acceslibre distinctes : même nom et même adresse). Ils sont conservés tels quels.

## Vérifier toutes les routes
```bash
python test_api.py
```
40 tests : routes en succès, CORS pour le front, filtres, pagination (toutes les pages, sans doublon ni oubli), erreurs 400 / 404 / 405.
Le test travaille sur une copie temporaire de la base (la vraie base n'est pas modifiée).

## Sources
- **Acceslibre** – https://acceslibre.beta.gouv.fr — données sous Licence Ouverte / Etalab 2.0
  (réutilisation libre en citant la source : chaque lieu importé garde un lien vers sa fiche).
- Jeu de données open data : https://www.data.gouv.fr/datasets/acceslibre/
- Schéma des données Acceslibre : https://schema.data.gouv.fr/MTES-MCT/acceslibre-schema/
- Documentation de l'API Acceslibre : https://acceslibre.beta.gouv.fr/api/docs/
  et code source https://github.com/MTES-MCT/acceslibre

## Lancer le projet
```bash
pip install -r requirements.txt
python import_acceslibre.py --fichier Ville_Montpellier.xlsx     # une fois, pour avoir les vrais lieux
python app.py
```
Puis ouvrir http://127.0.0.1:5000/lieux
(la base `accessibilite.db` est créée automatiquement, avec 4 lieux d'exemple « Données de test » à Paris et Lyon).

## Organisation du code
```
app.py                 # point d'entrée : crée l'application et branche les routes
config.py              # réglages : chemin de la base, nombre de lieux par page
database.py            # connexion SQLite, création des tables, migration
erreurs.py             # erreurs 400 / 404 / 405 / 500 renvoyées en JSON
routes/
  lieux.py             # les 3 routes /lieux : lit la requête, renvoie le JSON
  references.py        # les routes /categories et /handicaps
services/
  lieux.py             # la logique : recherche + pagination, détail, ajout (requêtes SQL)
  references.py        # listes des catégories et des handicaps
import_acceslibre.py   # import des données réelles Acceslibre (.xlsx, .csv ou API)
test_api.py            # vérification de toutes les routes
schema.sql             # création des tables
seed.sql               # données de test
requirements.txt
```
