"""
Vérification de toutes les routes (succès, erreurs 400 / 404 / 405, pagination).

Lancer :   python test_api.py
Le test travaille sur une COPIE temporaire de accessibilite.db : la vraie base n'est jamais modifiée.
Importer d'abord les données :   python import_acceslibre.py --fichier Ville_Montpellier.xlsx
"""
import math
import os
import shutil
import sqlite3
import tempfile
import unittest

# La copie temporaire doit être choisie AVANT d'importer l'application
BASE = os.path.dirname(os.path.abspath(__file__))
SOURCE_DB = os.path.join(BASE, "accessibilite.db")
DOSSIER = tempfile.mkdtemp()
os.environ["DB_PATH"] = os.path.join(DOSSIER, "test.db")
if os.path.exists(SOURCE_DB):
    shutil.copy(SOURCE_DB, os.environ["DB_PATH"])

from app import app  # noqa: E402
from config import LIEUX_PAR_PAGE  # noqa: E402


def sql(requete, *params):
    """Requête directe sur la base : donne la bonne réponse, indépendamment de l'API."""
    db = sqlite3.connect(os.environ["DB_PATH"])
    try:
        return db.execute(requete, params).fetchall()
    finally:
        db.close()


class Base(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def erreur(self, reponse, code):
        """Vérifie le code HTTP et que l'erreur est bien en JSON {"erreur": ...}."""
        self.assertEqual(reponse.status_code, code, reponse.get_data(as_text=True))
        self.assertTrue(reponse.is_json)
        self.assertIn("erreur", reponse.get_json())
        return reponse.get_json()


class TestListe(Base):
    def test_tous_les_lieux(self):
        r = self.client.get("/lieux")
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertEqual(d["total"], sql("SELECT COUNT(*) FROM lieu")[0][0])
        self.assertEqual(d["page"], 1)
        self.assertEqual(d["par_page"], LIEUX_PAR_PAGE)
        self.assertEqual(d["pages"], math.ceil(d["total"] / LIEUX_PAR_PAGE))
        self.assertEqual(len(d["lieux"]), min(LIEUX_PAR_PAGE, d["total"]))

    def test_champs_d_un_lieu_de_la_liste(self):
        lieu = self.client.get("/lieux").get_json()["lieux"][0]
        # mêmes champs que la liste déjà sur dev (le front et la carte utilisent latitude / longitude)
        self.assertEqual(set(lieu), {"id_lieu", "nom", "adresse", "ville", "code_postal",
                                     "latitude", "longitude", "description", "categorie"})

    def test_filtre_ville(self):
        attendu = sql("SELECT COUNT(*) FROM lieu WHERE ville = 'Montpellier'")[0][0]
        self.assertGreater(attendu, 0, "importer d'abord Ville_Montpellier.xlsx")
        d = self.client.get("/lieux?ville=Montpellier").get_json()
        self.assertEqual(d["total"], attendu)
        for lieu in d["lieux"]:
            self.assertEqual(lieu["ville"], "Montpellier")

    def test_ville_sans_tenir_compte_de_la_casse(self):
        a = self.client.get("/lieux?ville=montpellier").get_json()["total"]
        b = self.client.get("/lieux?ville=MONTPELLIER").get_json()["total"]
        self.assertEqual(a, b)
        self.assertGreater(a, 0)

    def test_ville_inconnue_donne_une_liste_vide(self):
        r = self.client.get("/lieux?ville=Atlantis")
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertEqual((d["total"], d["pages"], d["lieux"]), (0, 0, []))

    def test_filtre_categorie(self):
        attendu = sql("""SELECT COUNT(*) FROM lieu l JOIN categorie c USING(id_categorie)
                         WHERE c.nom = 'Pharmacie'""")[0][0]
        self.assertGreater(attendu, 0)
        d = self.client.get("/lieux?categorie=Pharmacie").get_json()
        self.assertEqual(d["total"], attendu)
        for lieu in d["lieux"]:
            self.assertEqual(lieu["categorie"], "Pharmacie")

    def test_categorie_majuscules_accentuees(self):
        # LOWER de SQLite ne gère pas les majuscules accentuées : « BOULANGERIE PÂTISSERIE »
        a = self.client.get("/lieux?categorie=Boulangerie Pâtisserie").get_json()["total"]
        b = self.client.get("/lieux?categorie=BOULANGERIE PÂTISSERIE").get_json()["total"]
        self.assertGreater(a, 0)
        self.assertEqual(a, b)

    def test_filtre_handicap(self):
        for handicap in ("Moteur", "Visuel", "Auditif", "Cognitif"):
            attendu = sql("""SELECT COUNT(DISTINCT lc.id_lieu) FROM lieu_critere lc
                             JOIN critere cr USING(id_critere) JOIN handicap h USING(id_handicap)
                             WHERE h.nom = ?""", handicap)[0][0]
            d = self.client.get(f"/lieux?handicap={handicap}").get_json()
            self.assertEqual(d["total"], attendu, handicap)
            self.assertGreater(attendu, 0, handicap)

    def test_filtres_combines(self):
        attendu = sql("""SELECT COUNT(*) FROM lieu l JOIN categorie c USING(id_categorie)
                         WHERE l.ville = 'Montpellier' AND c.nom = 'Pharmacie'
                           AND l.id_lieu IN (SELECT lc.id_lieu FROM lieu_critere lc
                                             JOIN critere cr USING(id_critere)
                                             JOIN handicap h USING(id_handicap)
                                             WHERE h.nom = 'Moteur')""")[0][0]
        d = self.client.get("/lieux?ville=Montpellier&categorie=Pharmacie&handicap=Moteur").get_json()
        self.assertEqual(d["total"], attendu)
        self.assertGreater(attendu, 0)

    def test_filtres_et_page_ensemble(self):
        d = self.client.get("/lieux?ville=Montpellier&page=2").get_json()
        self.assertEqual(d["page"], 2)
        self.assertEqual(len(d["lieux"]), LIEUX_PAR_PAGE)


class TestPagination(Base):
    def test_toutes_les_pages_sans_doublon_ni_oubli(self):
        premiere = self.client.get("/lieux").get_json()
        vus = []
        for page in range(1, premiere["pages"] + 1):
            d = self.client.get(f"/lieux?page={page}").get_json()
            self.assertEqual(d["page"], page)
            vus += [lieu["id_lieu"] for lieu in d["lieux"]]
        self.assertEqual(len(vus), premiere["total"])
        self.assertEqual(len(set(vus)), premiere["total"], "un lieu apparaît sur deux pages")
        self.assertEqual(set(vus), {r[0] for r in sql("SELECT id_lieu FROM lieu")})

    def test_derniere_page_partielle(self):
        premiere = self.client.get("/lieux").get_json()
        d = self.client.get(f"/lieux?page={premiere['pages']}").get_json()
        reste = premiere["total"] - (premiere["pages"] - 1) * LIEUX_PAR_PAGE
        self.assertEqual(len(d["lieux"]), reste)

    def test_page_par_defaut_est_la_1(self):
        self.assertEqual(self.client.get("/lieux").get_json(), self.client.get("/lieux?page=1").get_json())

    def test_page_inexistante_404(self):
        pages = self.client.get("/lieux").get_json()["pages"]
        e = self.erreur(self.client.get(f"/lieux?page={pages + 1}"), 404)
        self.assertEqual(e["pages"], pages)
        self.erreur(self.client.get("/lieux?page=99999999999999999999"), 404)

    def test_page_inexistante_avec_filtre_sans_resultat_404(self):
        self.erreur(self.client.get("/lieux?ville=Atlantis&page=2"), 404)

    def test_page_invalide_400(self):
        for valeur in ("0", "-1", "abc", "1.5", "1e2", "%C2%B2", "%20"):
            with self.subTest(page=valeur):
                self.erreur(self.client.get(f"/lieux?page={valeur}"), 400)
        self.erreur(self.client.get("/lieux?page="), 400)


class TestErreursListe(Base):
    def test_filtre_inconnu_400(self):
        e = self.erreur(self.client.get("/lieux?couleur=bleu"), 400)
        self.assertIn("page", e["filtres_possibles"])

    def test_filtre_vide_400(self):
        for filtre in ("ville", "categorie", "handicap"):
            self.erreur(self.client.get(f"/lieux?{filtre}="), 400)

    def test_handicap_invalide_400(self):
        e = self.erreur(self.client.get("/lieux?handicap=Mental"), 400)
        self.assertEqual(sorted(e["valeurs_possibles"]), ["Auditif", "Cognitif", "Moteur", "Visuel"])

    def test_categorie_invalide_400(self):
        self.erreur(self.client.get("/lieux?categorie=Inexistante"), 400)


class TestDetail(Base):
    def test_detail_lieu_importe(self):
        ligne = sql("SELECT id_lieu, nom FROM lieu WHERE source = 'Acceslibre' ORDER BY id_lieu LIMIT 1")[0]
        r = self.client.get(f"/lieux/{ligne[0]}")
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertEqual(d["nom"], ligne[1])
        self.assertEqual(d["source"]["nom"], "Acceslibre")
        self.assertTrue(d["source"]["url"].startswith("https://acceslibre.beta.gouv.fr/"))
        self.assertIsInstance(d["criteres"], list)

    def test_detail_avec_criteres(self):
        id_lieu = sql("SELECT id_lieu FROM lieu_critere GROUP BY id_lieu ORDER BY COUNT(*) DESC LIMIT 1")[0][0]
        d = self.client.get(f"/lieux/{id_lieu}").get_json()
        self.assertGreater(len(d["criteres"]), 0)
        self.assertEqual(set(d["criteres"][0]), {"id_critere", "libelle", "handicap", "precision"})

    def test_detail_lieu_sans_critere(self):
        id_lieu = sql("SELECT id_lieu FROM lieu WHERE id_lieu NOT IN (SELECT id_lieu FROM lieu_critere) LIMIT 1")
        if id_lieu:
            d = self.client.get(f"/lieux/{id_lieu[0][0]}").get_json()
            self.assertEqual(d["criteres"], [])

    def test_lieu_introuvable_404(self):
        self.erreur(self.client.get("/lieux/9999999"), 404)
        self.erreur(self.client.get("/lieux/0"), 404)
        self.erreur(self.client.get("/lieux/99999999999999999999"), 404)  # plus grand que ce que SQLite accepte

    def test_identifiant_invalide_400(self):
        for valeur in ("abc", "-1", "1.5", "%C2%B2", "1%20", "0x10"):
            with self.subTest(id=valeur):
                self.erreur(self.client.get(f"/lieux/{valeur}"), 400)


class TestAjout(Base):
    VALIDE = {"nom": "Médiathèque Test", "adresse": "3 rue Test", "ville": "Lyon",
              "code_postal": "69003", "categorie": "Loisirs"}

    def test_ajout_complet_201(self):
        avant = self.client.get("/lieux").get_json()["total"]
        corps = {**self.VALIDE, "latitude": 45.76, "longitude": 4.85, "description": "Test",
                 "criteres": [{"id_critere": 1, "precision": "Entrée côté parking"}, 7]}
        r = self.client.post("/lieux", json=corps)
        self.assertEqual(r.status_code, 201, r.get_data(as_text=True))
        lieu = r.get_json()
        self.assertEqual(lieu["source"]["nom"], "Saisie manuelle")
        self.assertEqual({c["id_critere"] for c in lieu["criteres"]}, {1, 7})
        # le lieu créé est lisible et apparaît dans la liste
        self.assertEqual(self.client.get(f"/lieux/{lieu['id_lieu']}").get_json(), lieu)
        self.assertEqual(self.client.get("/lieux").get_json()["total"], avant + 1)

    def test_ajout_minimal_201(self):
        r = self.client.post("/lieux", json=self.VALIDE)
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.get_json()["criteres"], [])

    def test_categorie_en_majuscules_accentuees(self):
        r = self.client.post("/lieux", json={**self.VALIDE, "categorie": "MUSÉE"})
        self.assertEqual(r.status_code, 201, r.get_data(as_text=True))

    def test_champs_obligatoires_manquants_400(self):
        e = self.erreur(self.client.post("/lieux", json={}), 400)
        self.assertEqual(set(e["champs"]), {"nom", "adresse", "ville", "code_postal", "categorie"})

    def test_valeurs_invalides_400(self):
        mauvais = [
            {"code_postal": "123"}, {"code_postal": "ABCDE"}, {"code_postal": "١٢٣٤٥"},
            {"nom": "   "}, {"nom": 12}, {"categorie": "Inexistante"},
            {"latitude": 91}, {"longitude": -181}, {"latitude": "45"}, {"latitude": True},
            {"criteres": "1"}, {"criteres": [999999]}, {"criteres": [1, 1]},
            {"criteres": [[1]]}, {"criteres": [{"id_critere": [1]}]}, {"criteres": [True]},
            {"criteres": [{"id_critere": 1, "precision": ["x"]}]}, {"description": 5},
        ]
        for changement in mauvais:
            with self.subTest(changement=changement):
                self.erreur(self.client.post("/lieux", json={**self.VALIDE, **changement}), 400)

    def test_corps_invalide_400(self):
        self.erreur(self.client.post("/lieux", data="pas du json", content_type="application/json"), 400)
        self.erreur(self.client.post("/lieux"), 400)
        self.erreur(self.client.post("/lieux", json=[1, 2]), 400)
        self.erreur(self.client.post("/lieux", data="nom=x", content_type="application/x-www-form-urlencoded"), 400)

    def test_rien_n_est_enregistre_si_erreur(self):
        avant = self.client.get("/lieux").get_json()["total"]
        self.client.post("/lieux", json={**self.VALIDE, "criteres": [1, 999999]})
        self.assertEqual(self.client.get("/lieux").get_json()["total"], avant)


class TestListesReference(Base):
    def test_categories(self):
        r = self.client.get("/categories")
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        attendu = sql("SELECT COUNT(*) FROM categorie")[0][0]
        self.assertEqual(d["total"], attendu)
        self.assertEqual(len(d["categories"]), attendu)
        self.assertEqual(set(d["categories"][0]), {"id_categorie", "nom"})
        noms = [c["nom"].casefold() for c in d["categories"]]
        self.assertEqual(noms, sorted(noms))

    def test_handicaps(self):
        r = self.client.get("/handicaps")
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertEqual(d["total"], 4)
        self.assertEqual({h["nom"] for h in d["handicaps"]}, {"Moteur", "Visuel", "Auditif", "Cognitif"})
        self.assertEqual(set(d["handicaps"][0]), {"id_handicap", "nom"})

    def test_les_valeurs_donnees_marchent_comme_filtres(self):
        """Le front remplit ses menus avec ces listes : chaque valeur doit être acceptée par /lieux."""
        for h in self.client.get("/handicaps").get_json()["handicaps"]:
            self.assertEqual(self.client.get("/lieux", query_string={"handicap": h["nom"]}).status_code, 200)
        for c in self.client.get("/categories").get_json()["categories"]:
            self.assertEqual(self.client.get("/lieux", query_string={"categorie": c["nom"]}).status_code, 200)

    def test_methode_non_autorisee_405(self):
        self.erreur(self.client.post("/categories"), 405)
        self.erreur(self.client.delete("/handicaps"), 405)


class TestCors(Base):
    """Le front (Live Server, port 5500) doit pouvoir appeler l'API depuis le navigateur."""

    def test_front_autorise_sur_les_routes(self):
        for origine in ("http://127.0.0.1:5500", "http://localhost:5500"):
            for route in ("/lieux", "/lieux/1", "/categories", "/handicaps"):
                r = self.client.get(route, headers={"Origin": origine})
                self.assertEqual(r.headers.get("Access-Control-Allow-Origin"), origine, route)

    def test_autre_origine_non_autorisee(self):
        r = self.client.get("/lieux", headers={"Origin": "http://exemple.com"})
        self.assertIsNone(r.headers.get("Access-Control-Allow-Origin"))


class TestAutresErreurs(Base):
    def test_route_inconnue_404_en_json(self):
        self.erreur(self.client.get("/nimportequoi"), 404)
        self.erreur(self.client.get("/lieux/1/criteres"), 404)

    def test_methode_non_autorisee_405_en_json(self):
        e = self.erreur(self.client.delete("/lieux"), 405)
        self.assertIn("GET", e["methodes_possibles"])
        self.erreur(self.client.put("/lieux/1"), 405)
        self.erreur(self.client.post("/lieux/1"), 405)


def tearDownModule():
    shutil.rmtree(DOSSIER, ignore_errors=True)


if __name__ == "__main__":
    unittest.main(verbosity=2)
