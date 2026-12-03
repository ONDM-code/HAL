"""Accès à la base SQLite : connexion, création des tables, migration."""
import os
import sqlite3

from flask import g

import config


def _minuscule(texte):
    # La fonction LOWER de SQLite ne gère pas les majuscules accentuées (É, Î...).
    # Celle-ci les gère : on l'utilise pour comparer les filtres sans tenir compte de la casse.
    return texte.casefold() if isinstance(texte, str) else texte


def connexion(chemin=None):
    db = sqlite3.connect(chemin or config.DB_PATH)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys = ON")
    db.create_function("minuscule", 1, _minuscule, deterministic=True)
    return db


def get_db():
    """Une connexion par requête, fermée automatiquement à la fin (même en cas d'erreur)."""
    if "db" not in g:
        g.db = connexion()
    return g.db


def fermer_db(_erreur=None):
    db = g.pop("db", None)
    if db is not None:
        db.close()


def migrer(db):
    """Ajoute les colonnes 'source' aux bases créées avec l'ancienne version du schéma."""
    colonnes = {r[1] for r in db.execute("PRAGMA table_info(lieu)")}
    if colonnes and "source" not in colonnes:
        db.execute("ALTER TABLE lieu ADD COLUMN source TEXT NOT NULL DEFAULT 'Saisie manuelle'")
        db.execute("ALTER TABLE lieu ADD COLUMN id_source TEXT")
        db.execute("ALTER TABLE lieu ADD COLUMN url_source TEXT")
        db.execute("UPDATE lieu SET source = 'Données de test'")


def _lire(nom_fichier):
    with open(os.path.join(config.BASE_DIR, nom_fichier), encoding="utf-8") as f:
        return f.read()


def init_db(chemin=None):
    """Crée les tables, et ajoute les données de test au premier lancement."""
    chemin = chemin or config.DB_PATH
    premiere_fois = not os.path.exists(chemin)
    db = sqlite3.connect(chemin)
    migrer(db)
    db.executescript(_lire("schema.sql"))
    if premiere_fois:
        db.executescript(_lire("seed.sql"))
    db.commit()
    db.close()
