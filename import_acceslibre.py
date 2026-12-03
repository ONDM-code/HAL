"""
Import des données réelles d'Acceslibre dans notre base.

Source : Acceslibre (https://acceslibre.beta.gouv.fr), base publique de l'accessibilité
des établissements recevant du public (ERP). Données sous Licence Ouverte / Etalab 2.0 :
on peut les réutiliser librement à condition de citer la source -> chaque lieu importé
garde source = 'Acceslibre' et un lien vers sa fiche d'origine (renvoyés par l'API).

Deux façons d'importer :

1) Depuis un fichier open data (pas besoin de clé) : CSV (data.gouv.fr, ~500 Mo, France entière)
   ou tableur Excel .xlsx (ex. Ville_Montpellier.xlsx : les 2 411 établissements de Montpellier)
       python import_acceslibre.py --fichier Ville_Montpellier.xlsx
       python import_acceslibre.py --fichier acceslibre.csv --ville Paris --max 500
       python import_acceslibre.py --fichier acceslibre.csv --code-postal 69003
   (--csv est un ancien nom de --fichier, il fonctionne toujours)

2) Depuis l'API Acceslibre (clé API à demander sur https://acceslibre.beta.gouv.fr/api/docs/)
       export ACCESLIBRE_API_KEY="votre_cle"        (Windows : set ACCESLIBRE_API_KEY=votre_cle)
       python import_acceslibre.py --api --ville Lyon --max 200

Relancer l'import met à jour les lieux déjà importés (pas de doublons, grâce à l'uuid Acceslibre).
Par défaut TOUS les lieux sont importés, même ceux dont l'accessibilité n'est pas (ou peu) renseignée :
le site affichera « non renseigné ». (--ignorer-sans-critere pour ne garder que ceux qui ont au moins un critère.)
"""
import argparse
import csv
import json
import os
import sqlite3
import sys
import urllib.error
import urllib.parse
import urllib.request

from config import DB_PATH
from database import connexion, init_db

SOURCE = "Acceslibre"
URL_FICHE = "https://acceslibre.beta.gouv.fr/uuid/{uuid}/"
URL_API = "https://acceslibre.beta.gouv.fr/api/erps/"

# Les 4 handicaps de notre base. Acceslibre dit "mental", nous disons "Cognitif".
MOTEUR, VISUEL, AUDITIF, COGNITIF = "Moteur", "Visuel", "Auditif", "Cognitif"


# ---------------------------------------------------------------------------
# Conversion des valeurs (le CSV contient du texte, l'API du JSON)
# ---------------------------------------------------------------------------

def vrai(valeur):
    """True / 'true' / 't' (écriture du fichier Acceslibre) -> True ; tout le reste (False, 'f', '', None) -> False."""
    return valeur is True or str(valeur).strip().lower() in ("true", "t")


def liste(valeur):
    """['bim', 'lsf'] ou '["bim", "lsf"]' (texte du CSV) -> ['bim', 'lsf']"""
    if isinstance(valeur, list):
        return valeur
    if not valeur:
        return []
    try:
        resultat = json.loads(valeur)
        return resultat if isinstance(resultat, list) else []
    except (ValueError, TypeError):
        return []


def nombre(valeur):
    try:
        return float(valeur) if valeur not in (None, "") else None
    except (TypeError, ValueError):
        return None


# ---------------------------------------------------------------------------
# Correspondance champs Acceslibre -> nos critères d'accessibilité
# (noms des champs : schéma officiel https://schema.data.gouv.fr/MTES-MCT/acceslibre-schema/)
# ---------------------------------------------------------------------------

EQUIPEMENTS_MALENTENDANTS = {
    "bim": ("Boucle magnétique", "Boucle à induction magnétique fixe"),
    "bmp": ("Boucle magnétique", "Boucle à induction magnétique portative"),
    "lsf": ("Accueil en langue des signes", None),
    "lpc": ("Langue française parlée complétée (LfPC)", None),
    "sts": ("Sous-titrage / transcription simultanée", None),
}


def criteres_acceslibre(a):
    """Reçoit un dictionnaire de champs Acceslibre, renvoie la liste
    (libellé du critère, handicap, précision) que l'on peut en déduire."""
    criteres = []

    def ajouter(libelle, handicap, precision=None):
        if libelle not in [c[0] for c in criteres]:
            criteres.append((libelle, handicap, precision))

    # --- Moteur ---
    if vrai(a.get("stationnement_pmr")):
        ajouter("Place de parking PMR", MOTEUR, "Dans l'établissement")
    elif vrai(a.get("stationnement_ext_pmr")):
        ajouter("Place de parking PMR", MOTEUR, "À proximité")
    if vrai(a.get("entree_plain_pied")):
        ajouter("Entrée de plain-pied", MOTEUR)
    for champ, ou in (("entree_marches_rampe", "à l'entrée"),
                      ("cheminement_ext_rampe", "sur le cheminement extérieur"),
                      ("accueil_cheminement_rampe", "vers l'accueil")):
        if a.get(champ) in ("fixe", "amovible"):
            ajouter("Rampe d'accès", MOTEUR, f"Rampe {a[champ]} {ou}")
    for champ, ou in (("entree_ascenseur", "à l'entrée"),
                      ("cheminement_ext_ascenseur", "sur le cheminement extérieur"),
                      ("accueil_cheminement_ascenseur", "vers l'accueil")):
        if vrai(a.get(champ)):
            ajouter("Ascenseur", MOTEUR, ou.capitalize())
    if vrai(a.get("sanitaires_adaptes")):
        ajouter("Toilettes adaptées", MOTEUR)
    if vrai(a.get("entree_pmr")):
        ajouter("Entrée spécifique PMR", MOTEUR)

    # --- Visuel ---
    if vrai(a.get("cheminement_ext_bande_guidage")):
        ajouter("Bandes podotactiles", VISUEL, "Bande de guidage sur le cheminement extérieur")
    if vrai(a.get("entree_balise_sonore")):
        ajouter("Balise sonore à l'entrée", VISUEL)
    if vrai(a.get("accueil_audiodescription_presence")):
        ajouter("Audiodescription", VISUEL)

    # --- Auditif ---
    for code in liste(a.get("accueil_equipements_malentendants")):
        if code in EQUIPEMENTS_MALENTENDANTS:
            libelle, precision = EQUIPEMENTS_MALENTENDANTS[code]
            ajouter(libelle, AUDITIF, precision)
    if vrai(a.get("accueil_equipements_malentendants_presence")) and not any(
        c[1] == AUDITIF for c in criteres
    ):
        ajouter("Équipement d'aide à l'audition", AUDITIF)

    # --- Cognitif ---
    if a.get("accueil_personnels") == "formés":
        ajouter("Personnel formé à l'accueil des personnes handicapées", COGNITIF)

    return criteres


# ---------------------------------------------------------------------------
# Lecture des sources -> format commun
# ---------------------------------------------------------------------------

def depuis_csv(ligne):
    """Une ligne du CSV open data -> dict au format commun."""
    adresse = " ".join(x for x in (ligne.get("numero"), ligne.get("voie"), ligne.get("lieu_dit")) if x)
    return {
        "uuid": ligne.get("id"),
        "nom": ligne.get("name"),
        "adresse": adresse,
        "ville": ligne.get("commune"),
        "code_postal": ligne.get("postal_code"),
        "latitude": nombre(ligne.get("latitude")),
        "longitude": nombre(ligne.get("longitude")),
        "activite": ligne.get("activite"),
        "url": URL_FICHE.format(uuid=ligne.get("id")),
        "accessibilite": ligne,  # dans le CSV, tous les champs sont au même niveau
    }


def depuis_api(erp):
    """Un ERP renvoyé par l'API -> dict au format commun."""
    # Dans l'API, l'accessibilité est rangée par section (entree, accueil...) : on aplatit.
    a = {}
    for section in (erp.get("accessibilite") or {}).values():
        if isinstance(section, dict):
            a.update(section)
    # 'adresse' contient "11 bis Rue de Cotte 75012 Paris" : on retire le CP et la ville
    adresse = erp.get("adresse") or ""
    fin = f" {erp.get('code_postal') or ''} {erp.get('commune') or ''}".rstrip()
    if fin.strip() and adresse.endswith(fin):
        adresse = adresse[: -len(fin)]
    coords = (erp.get("geom") or {}).get("coordinates") or [None, None]
    return {
        "uuid": erp.get("uuid"),
        "nom": erp.get("nom"),
        "adresse": adresse.strip(),
        "ville": erp.get("commune"),
        "code_postal": erp.get("code_postal"),
        "longitude": nombre(coords[0]),
        "latitude": nombre(coords[1]),
        "activite": (erp.get("activite") or {}).get("nom"),
        "url": erp.get("web_url") or URL_FICHE.format(uuid=erp.get("uuid")),
        "accessibilite": a,
    }


def _lignes_csv(chemin):
    with open(chemin, encoding="utf-8-sig", newline="") as f:
        debut = f.readline()
        f.seek(0)
        separateur = ";" if debut.count(";") > debut.count(",") else ","
        yield from csv.DictReader(f, delimiter=separateur)


def _texte_cellule(valeur):
    """Valeur d'une cellule Excel -> texte (comme dans le CSV) ; cellule vide -> None."""
    if valeur is None or valeur == "":
        return None
    if isinstance(valeur, float) and valeur.is_integer():
        valeur = int(valeur)
    return str(valeur)


def _lignes_xlsx(chemin):
    try:
        from openpyxl import load_workbook
    except ImportError:
        sys.exit("Pour lire un fichier .xlsx, installez openpyxl :  pip install -r requirements.txt")
    classeur = load_workbook(chemin, read_only=True, data_only=True)
    try:
        lignes = classeur.worksheets[0].iter_rows(values_only=True)
        entetes = [str(e).strip() if e is not None else "" for e in next(lignes, [])]
        for valeurs in lignes:
            if any(v not in (None, "") for v in valeurs):
                yield {e: _texte_cellule(v) for e, v in zip(entetes, valeurs)}
    finally:
        classeur.close()


def lire_fichier(chemin, ville=None, code_postal=None):
    """Lit un fichier Acceslibre (.csv ou .xlsx, mêmes colonnes) et renvoie les lieux au format commun."""
    lignes = _lignes_xlsx(chemin) if chemin.lower().endswith(".xlsx") else _lignes_csv(chemin)
    for ligne in lignes:
        if ville and (ligne.get("commune") or "").strip().lower() != ville.strip().lower():
            continue
        if code_postal and (ligne.get("postal_code") or "").strip() != code_postal:
            continue
        yield depuis_csv(ligne)


def lire_api(cle, ville=None, code_postal=None, maximum=None):
    params = {"page_size": 100}
    if ville:
        params["commune"] = ville
    if code_postal:
        params["code_postal"] = code_postal
    url = URL_API + "?" + urllib.parse.urlencode(params)
    lus = 0
    while url and (maximum is None or lus < maximum):
        requete = urllib.request.Request(
            url, headers={"Authorization": f"Api-Key {cle}", "Accept": "application/json"}
        )
        try:
            with urllib.request.urlopen(requete, timeout=30) as r:
                page = json.load(r)
        except urllib.error.HTTPError as e:
            if e.code in (401, 403):
                sys.exit("Clé API refusée par Acceslibre (vérifiez ACCESLIBRE_API_KEY).")
            sys.exit(f"Erreur de l'API Acceslibre : HTTP {e.code}")
        except urllib.error.URLError as e:
            sys.exit(f"Impossible de joindre l'API Acceslibre : {e.reason}")
        for erp in page.get("results", []):
            lus += 1
            yield depuis_api(erp)
        url = page.get("next")


# ---------------------------------------------------------------------------
# Écriture dans notre base
# ---------------------------------------------------------------------------

def jolie_ville(ville):
    """'SAINT-PARRES-AUX-TERTRES' -> 'Saint-Parres-Aux-Tertres' (le CSV mélange les écritures)."""
    ville = (ville or "").strip()
    return ville.title() if ville.isupper() else ville


class Importeur:
    def __init__(self, db):
        self.db = db
        self.cache_categories = {}
        self.cache_criteres = {}
        self.handicaps = {r["nom"]: r["id_handicap"] for r in db.execute("SELECT * FROM handicap")}

    def id_categorie(self, nom):
        nom = (nom or "").strip() or "Autre"
        nom = nom[0].upper() + nom[1:]
        if nom not in self.cache_categories:
            ligne = self.db.execute(
                "SELECT id_categorie FROM categorie WHERE LOWER(nom) = LOWER(?)", (nom,)
            ).fetchone()
            self.cache_categories[nom] = (
                ligne[0] if ligne else self.db.execute("INSERT INTO categorie (nom) VALUES (?)", (nom,)).lastrowid
            )
        return self.cache_categories[nom]

    def id_critere(self, libelle, handicap):
        cle = (libelle, handicap)
        if cle not in self.cache_criteres:
            id_h = self.handicaps[handicap]
            ligne = self.db.execute(
                "SELECT id_critere FROM critere WHERE libelle = ? AND id_handicap = ?", (libelle, id_h)
            ).fetchone()
            self.cache_criteres[cle] = (
                ligne[0] if ligne else self.db.execute(
                    "INSERT INTO critere (libelle, id_handicap) VALUES (?, ?)", (libelle, id_h)
                ).lastrowid
            )
        return self.cache_criteres[cle]

    def enregistrer(self, lieu, criteres):
        """Ajoute le lieu, ou le met à jour s'il a déjà été importé. Renvoie 'ajouté' ou 'mis à jour'."""
        valeurs = (
            lieu["nom"].strip(), lieu["adresse"] or "Adresse non renseignée", jolie_ville(lieu["ville"]),
            (lieu["code_postal"] or "").strip(), lieu["latitude"], lieu["longitude"],
            self.id_categorie(lieu["activite"]), lieu["url"],
        )
        existant = self.db.execute(
            "SELECT id_lieu FROM lieu WHERE source = ? AND id_source = ?", (SOURCE, lieu["uuid"])
        ).fetchone()
        if existant:
            id_lieu = existant[0]
            self.db.execute(
                """UPDATE lieu SET nom=?, adresse=?, ville=?, code_postal=?, latitude=?, longitude=?,
                                   id_categorie=?, url_source=? WHERE id_lieu=?""",
                valeurs + (id_lieu,),
            )
            self.db.execute("DELETE FROM lieu_critere WHERE id_lieu = ?", (id_lieu,))
            etat = "mis à jour"
        else:
            id_lieu = self.db.execute(
                """INSERT INTO lieu (nom, adresse, ville, code_postal, latitude, longitude,
                                     id_categorie, url_source, source, id_source)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                valeurs + (SOURCE, lieu["uuid"]),
            ).lastrowid
            etat = "ajouté"
        self.db.executemany(
            'INSERT INTO lieu_critere (id_lieu, id_critere, "precision") VALUES (?, ?, ?)',
            [(id_lieu, self.id_critere(lib, h), p) for lib, h, p in criteres],
        )
        return etat


def main(argv=None):
    p = argparse.ArgumentParser(description="Importe des lieux depuis Acceslibre.")
    source = p.add_mutually_exclusive_group(required=True)
    source.add_argument("--fichier", "--csv", dest="fichier", metavar="FICHIER",
                        help="fichier open data Acceslibre : .csv (data.gouv.fr) ou .xlsx")
    source.add_argument("--api", action="store_true", help="interroger l'API (clé dans ACCESLIBRE_API_KEY)")
    p.add_argument("--ville", help="ne garder qu'une commune (ex. Paris)")
    p.add_argument("--code-postal", help="ne garder qu'un code postal (ex. 75012)")
    p.add_argument("--max", type=int, default=0, help="nombre maximum de lieux importés (défaut 0 = sans limite)")
    p.add_argument("--ignorer-sans-critere", action="store_true",
                   help="ne pas importer les lieux sans aucune information d'accessibilité exploitable")
    p.add_argument("--db", default=DB_PATH, help="chemin de la base SQLite")
    args = p.parse_args(argv)
    maximum = args.max or None

    if args.api:
        cle = os.environ.get("ACCESLIBRE_API_KEY")
        if not cle:
            sys.exit("Variable ACCESLIBRE_API_KEY absente. Demandez une clé sur https://acceslibre.beta.gouv.fr/api/docs/")
        lieux = lire_api(cle, args.ville, args.code_postal, maximum)
    else:
        if not os.path.exists(args.fichier):
            sys.exit(f"Fichier introuvable : {args.fichier}")
        lieux = lire_fichier(args.fichier, args.ville, args.code_postal)

    init_db(args.db)
    db = connexion(args.db)
    importeur = Importeur(db)
    stats = {"ajouté": 0, "mis à jour": 0, "ignoré (sans critère)": 0, "ignoré (incomplet)": 0}
    try:
        with db:  # une seule transaction : si ça plante, rien n'est à moitié importé
            for lieu in lieux:
                if maximum and stats["ajouté"] + stats["mis à jour"] >= maximum:
                    break
                if not lieu["uuid"] or not (lieu["nom"] or "").strip() or not lieu["ville"]:
                    stats["ignoré (incomplet)"] += 1
                    continue
                criteres = criteres_acceslibre(lieu["accessibilite"])
                if not criteres and args.ignorer_sans_critere:
                    stats["ignoré (sans critère)"] += 1
                    continue
                stats[importeur.enregistrer(lieu, criteres)] += 1
    except sqlite3.Error as e:
        sys.exit(f"Erreur base de données, import annulé : {e}")
    finally:
        db.close()

    db = connexion(args.db)
    en_base = db.execute("SELECT COUNT(*) FROM lieu WHERE source = ?", (SOURCE,)).fetchone()[0]
    db.close()

    print("Import Acceslibre terminé :")
    for k, v in stats.items():
        print(f"  {k:<24} {v}")
    print(f"  {'lieux Acceslibre en base':<24} {en_base}")
    return stats


if __name__ == "__main__":
    main()
