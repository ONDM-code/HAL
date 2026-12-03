"""
API – Lieux accessibles aux personnes en situation de handicap
Lancer :  python app.py   puis ouvrir  http://127.0.0.1:5000/lieux

Routes (voir routes/lieux.py) :
  GET  /lieux          liste filtrable (ville, categorie, handicap) et paginée (?page=)
  GET  /lieux/<id>     détail d'un lieu
  POST /lieux          ajout d'un lieu (JSON)
  GET  /categories     liste des catégories      (voir routes/references.py)
  GET  /handicaps      liste des types de handicap

Erreurs renvoyées en JSON : {"erreur": "message"}   (voir erreurs.py)
"""
from flask import Flask
from flask_cors import CORS

from database import fermer_db, init_db
from erreurs import enregistrer_erreurs
from routes.lieux import lieux_bp
from routes.references import references_bp

app = Flask(__name__)
app.json.ensure_ascii = False  # garde les accents dans le JSON
app.json.sort_keys = False     # garde l'ordre des champs

# Autorise le frontend local (Live Server, port 5500) à appeler l'API : même réglage que la version déjà sur dev.
CORS(
    app,
    resources={r"/(lieux|categories|handicaps)(/.*)?": {
        "origins": ["http://127.0.0.1:5500", "http://localhost:5500"],
    }},
)

app.register_blueprint(lieux_bp)
app.register_blueprint(references_bp)
app.teardown_appcontext(fermer_db)
enregistrer_erreurs(app)

init_db()

if __name__ == "__main__":
    app.run(debug=True)
