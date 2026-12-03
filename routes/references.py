"""Routes /categories et /handicaps : listes utilisées par les filtres du front."""
from flask import Blueprint, jsonify

from database import get_db
from services import references as service

references_bp = Blueprint("references", __name__)


@references_bp.get("/categories")
def liste_categories():
    """Liste des catégories : {"total": 176, "categories": [{"id_categorie": 1, "nom": "Musée"}, ...]}"""
    categories = service.lister_categories(get_db())
    return jsonify({"total": len(categories), "categories": categories})


@references_bp.get("/handicaps")
def liste_handicaps():
    """Liste des types de handicap : {"total": 4, "handicaps": [{"id_handicap": 1, "nom": "Moteur"}, ...]}"""
    handicaps = service.lister_handicaps(get_db())
    return jsonify({"total": len(handicaps), "handicaps": handicaps})
