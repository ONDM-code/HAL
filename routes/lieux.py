"""Routes /lieux : lit la requête HTTP, appelle le service, renvoie le JSON."""
import re

from flask import Blueprint, jsonify, request

from database import get_db
from erreurs import ErreurAPI
from services import lieux as service

lieux_bp = Blueprint("lieux", __name__)

FILTRES_AUTORISES = ("ville", "categorie", "handicap", "page")


@lieux_bp.get("/lieux")
def liste_lieux():
    """Liste filtrée et paginée : /lieux?ville=Montpellier&categorie=Pharmacie&handicap=Moteur&page=2"""
    inconnus = sorted(set(request.args) - set(FILTRES_AUTORISES))
    if inconnus:
        raise ErreurAPI(400, f"Filtre invalide : {', '.join(inconnus)}.",
                        filtres_possibles=sorted(FILTRES_AUTORISES))
    for nom, valeur in request.args.items():
        if not valeur.strip():
            raise ErreurAPI(400, f"Filtre invalide : '{nom}' est vide.")

    page = request.args.get("page", "1")
    if not re.fullmatch(r"[0-9]+", page) or int(page) < 1:
        raise ErreurAPI(400, f"Filtre invalide : page « {page} » doit être un entier supérieur ou égal à 1.")

    resultat = service.lister_lieux(
        get_db(),
        ville=request.args.get("ville"),
        categorie=request.args.get("categorie"),
        handicap=request.args.get("handicap"),
        page=int(page),
    )
    return jsonify(resultat)


@lieux_bp.get("/lieux/<id_lieu>")
def un_lieu(id_lieu):
    """Détail d'un lieu : /lieux/1"""
    if not re.fullmatch(r"[0-9]+", id_lieu):
        raise ErreurAPI(400, f"Identifiant invalide : « {id_lieu} » n'est pas un nombre.")
    return jsonify(service.lire_lieu(get_db(), int(id_lieu)))


@lieux_bp.post("/lieux")
def ajouter_lieu():
    """Ajout d'un lieu. Corps JSON attendu :
    {
      "nom": "Médiathèque X", "adresse": "3 rue Y", "ville": "Lyon", "code_postal": "69003",
      "categorie": "Loisirs",                        (nom d'une catégorie existante)
      "latitude": 45.76, "longitude": 4.85,          (facultatif)
      "description": "...",                          (facultatif)
      "criteres": [ {"id_critere": 1, "precision": "Entrée côté parking"}, 7 ]   (facultatif)
    }"""
    lieu = service.ajouter_lieu(get_db(), request.get_json(silent=True))
    return jsonify(lieu), 201
