"""Réglages de l'API (chemin de la base, taille des pages)."""
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Base SQLite. On peut la changer sans toucher au code : set DB_PATH=autre.db
DB_PATH = os.environ.get("DB_PATH", os.path.join(BASE_DIR, "accessibilite.db"))

# Pagination de GET /lieux : nombre de lieux renvoyés par page
LIEUX_PAR_PAGE = 20
