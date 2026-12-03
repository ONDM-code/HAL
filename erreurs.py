"""Gestion des erreurs : toutes les erreurs de l'API sont renvoyées en JSON {"erreur": "..."}."""
from flask import jsonify, request
from werkzeug.exceptions import HTTPException


class ErreurAPI(Exception):
    """Erreur voulue (400, 404...) : le code HTTP, un message, et des détails facultatifs."""

    def __init__(self, code, message, **details):
        super().__init__(message)
        self.code, self.message, self.details = code, message, details


def enregistrer_erreurs(app):
    @app.errorhandler(ErreurAPI)
    def erreur_api(e):
        return jsonify({"erreur": e.message, **e.details}), e.code

    @app.errorhandler(HTTPException)
    def erreur_http(e):
        # Erreurs gérées par Flask lui-même (par défaut en HTML) : on les passe en JSON
        if e.code == 404:
            message = f"Route introuvable : {request.path}"
        elif e.code == 405:
            message = f"Méthode {request.method} non autorisée sur {request.path}"
        else:
            message = e.description
        reponse = {"erreur": message}
        if e.code == 405 and e.valid_methods:
            reponse["methodes_possibles"] = sorted(e.valid_methods)
        return jsonify(reponse), e.code

    @app.errorhandler(Exception)
    def erreur_interne(e):
        app.logger.exception(e)
        return jsonify({"erreur": "Erreur interne du serveur."}), 500
