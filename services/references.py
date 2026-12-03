"""Listes de référence : catégories et types de handicap (requêtes SQL incluses)."""


def lister_categories(db):
    lignes = db.execute(
        "SELECT id_categorie, nom FROM categorie ORDER BY minuscule(nom), id_categorie"
    ).fetchall()
    return [dict(ligne) for ligne in lignes]


def lister_handicaps(db):
    lignes = db.execute(
        "SELECT id_handicap, nom FROM handicap ORDER BY minuscule(nom), id_handicap"
    ).fetchall()
    return [dict(ligne) for ligne in lignes]
