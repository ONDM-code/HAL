"""Logique des lieux : recherche filtrée + pagination, détail, ajout (requêtes SQL incluses)."""
import math
import re

from config import LIEUX_PAR_PAGE
from erreurs import ErreurAPI

ID_MAX_SQLITE = 2**63 - 1  # au-delà, SQLite refuse le nombre : le lieu ne peut pas exister

DEPUIS_LIEUX = "FROM lieu l JOIN categorie c ON c.id_categorie = l.id_categorie"


# ---------------------------------------------------------------------------
# Liste filtrée et paginée
# ---------------------------------------------------------------------------

def verifier_valeur(db, table, valeur, nom_filtre):
    """Vérifie qu'une catégorie / un handicap existe, sinon erreur 400 'filtre invalide'."""
    valeurs = [r[0] for r in db.execute(f"SELECT nom FROM {table} ORDER BY nom")]
    if valeur.casefold() not in [v.casefold() for v in valeurs]:
        raise ErreurAPI(400, f"Filtre invalide : {nom_filtre} « {valeur} » n'existe pas.",
                        valeurs_possibles=valeurs)


def lister_lieux(db, ville=None, categorie=None, handicap=None, page=1):
    conditions, params = [], []

    if ville:
        conditions.append("minuscule(l.ville) = minuscule(?)")
        params.append(ville)
    if categorie:
        verifier_valeur(db, "categorie", categorie, "catégorie")
        conditions.append("minuscule(c.nom) = minuscule(?)")
        params.append(categorie)
    if handicap:
        verifier_valeur(db, "handicap", handicap, "handicap")
        conditions.append(
            """l.id_lieu IN (SELECT lc.id_lieu FROM lieu_critere lc
                            JOIN critere cr ON cr.id_critere = lc.id_critere
                            JOIN handicap h ON h.id_handicap = cr.id_handicap
                            WHERE minuscule(h.nom) = minuscule(?))"""
        )
        params.append(handicap)

    where = (" WHERE " + " AND ".join(conditions)) if conditions else ""

    total = db.execute(f"SELECT COUNT(*) {DEPUIS_LIEUX}{where}", params).fetchone()[0]
    pages = math.ceil(total / LIEUX_PAR_PAGE)
    if page > max(pages, 1):
        raise ErreurAPI(404, f"Page introuvable : la page {page} n'existe pas "
                             f"(dernière page : {max(pages, 1)}).", pages=pages)

    # Tri stable (nom puis id) : sinon un lieu pourrait apparaître sur deux pages, ou sur aucune
    lignes = db.execute(
        f"""SELECT l.id_lieu, l.nom, l.adresse, l.ville, l.code_postal,
                   l.latitude, l.longitude, l.description, c.nom AS categorie
            {DEPUIS_LIEUX}{where}
            ORDER BY minuscule(l.nom), l.id_lieu
            LIMIT ? OFFSET ?""",
        params + [LIEUX_PAR_PAGE, (page - 1) * LIEUX_PAR_PAGE],
    ).fetchall()

    return {
        "total": total,            # nombre de lieux qui correspondent aux filtres (toutes pages)
        "page": page,
        "pages": pages,
        "par_page": LIEUX_PAR_PAGE,
        "lieux": [dict(r) for r in lignes],
    }


# ---------------------------------------------------------------------------
# Détail d'un lieu
# ---------------------------------------------------------------------------

def detail_lieu(db, id_lieu):
    """Renvoie le lieu complet (dict) ou None s'il n'existe pas."""
    if id_lieu > ID_MAX_SQLITE:
        return None
    lieu = db.execute(
        f"SELECT l.*, c.nom AS categorie {DEPUIS_LIEUX} WHERE l.id_lieu = ?", (id_lieu,)
    ).fetchone()
    if lieu is None:
        return None

    criteres = db.execute(
        """SELECT cr.id_critere, cr.libelle, h.nom AS handicap, lc."precision"
           FROM lieu_critere lc
           JOIN critere cr ON cr.id_critere = lc.id_critere
           JOIN handicap h ON h.id_handicap = cr.id_handicap
           WHERE lc.id_lieu = ?
           ORDER BY h.id_handicap, cr.libelle""",
        (id_lieu,),
    ).fetchall()

    return {
        "id_lieu": lieu["id_lieu"],
        "nom": lieu["nom"],
        "categorie": lieu["categorie"],
        "adresse": lieu["adresse"],
        "ville": lieu["ville"],
        "code_postal": lieu["code_postal"],
        "latitude": lieu["latitude"],
        "longitude": lieu["longitude"],
        "description": lieu["description"],
        "criteres": [dict(c) for c in criteres],
        "source": {"nom": lieu["source"], "url": lieu["url_source"]},
    }


def lire_lieu(db, id_lieu):
    lieu = detail_lieu(db, id_lieu)
    if lieu is None:
        raise ErreurAPI(404, f"Lieu introuvable : aucun lieu avec l'id {id_lieu}.")
    return lieu


# ---------------------------------------------------------------------------
# Ajout d'un lieu
# ---------------------------------------------------------------------------

def ajouter_lieu(db, donnees):
    """Valide le JSON reçu, enregistre le lieu et renvoie son détail.
    Toutes les erreurs de validation sont renvoyées d'un coup (400, détail par champ)."""
    if not isinstance(donnees, dict):
        raise ErreurAPI(400, "Le corps de la requête doit être un objet JSON.")

    erreurs = {}

    def texte(champ, obligatoire=True):
        valeur = donnees.get(champ)
        if valeur is None or (isinstance(valeur, str) and not valeur.strip()):
            if obligatoire:
                erreurs[champ] = "Champ obligatoire."
            return None
        if not isinstance(valeur, str):
            erreurs[champ] = "Doit être du texte."
            return None
        return valeur.strip()

    def coordonnee(champ, mini, maxi):
        valeur = donnees.get(champ)
        if valeur is None:
            return None
        if isinstance(valeur, bool) or not isinstance(valeur, (int, float)) or not mini <= valeur <= maxi:
            erreurs[champ] = f"Doit être un nombre entre {mini} et {maxi}."
            return None
        return float(valeur)

    nom = texte("nom")
    adresse = texte("adresse")
    ville = texte("ville")
    code_postal = texte("code_postal")
    nom_categorie = texte("categorie")
    description = texte("description", obligatoire=False)
    latitude = coordonnee("latitude", -90, 90)
    longitude = coordonnee("longitude", -180, 180)

    if code_postal and not re.fullmatch(r"[0-9]{5}", code_postal):
        erreurs["code_postal"] = "Doit contenir exactement 5 chiffres."

    id_categorie = None
    if nom_categorie:
        ligne = db.execute(
            "SELECT id_categorie FROM categorie WHERE minuscule(nom) = minuscule(?)", (nom_categorie,)
        ).fetchone()
        if ligne:
            id_categorie = ligne[0]
        else:
            erreurs["categorie"] = f"Catégorie « {nom_categorie} » inconnue."

    # Critères : liste d'ids ou d'objets {"id_critere": .., "precision": ..}
    criteres = []
    liste = donnees.get("criteres", [])
    if not isinstance(liste, list):
        erreurs["criteres"] = "Doit être une liste."
    else:
        ids_existants = {r[0] for r in db.execute("SELECT id_critere FROM critere")}
        for i, c in enumerate(liste):
            id_c, precision = (c.get("id_critere"), c.get("precision")) if isinstance(c, dict) else (c, None)
            if isinstance(id_c, bool) or not isinstance(id_c, int) or id_c not in ids_existants:
                erreurs[f"criteres[{i}]"] = f"Critère inconnu : {id_c!r}."
            elif precision is not None and not isinstance(precision, str):
                erreurs[f"criteres[{i}]"] = "La précision doit être du texte."
            elif id_c in [x[0] for x in criteres]:
                erreurs[f"criteres[{i}]"] = f"Critère {id_c} en double."
            else:
                criteres.append((id_c, precision))

    if erreurs:
        raise ErreurAPI(400, "Données invalides.", champs=erreurs)

    with db:  # transaction : tout est enregistré, ou rien
        id_lieu = db.execute(
            """INSERT INTO lieu (nom, adresse, ville, code_postal, latitude, longitude,
                                 description, id_categorie, source)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Saisie manuelle')""",
            (nom, adresse, ville, code_postal, latitude, longitude, description, id_categorie),
        ).lastrowid
        db.executemany(
            'INSERT INTO lieu_critere (id_lieu, id_critere, "precision") VALUES (?, ?, ?)',
            [(id_lieu, id_c, p) for id_c, p in criteres],
        )
    return detail_lieu(db, id_lieu)
