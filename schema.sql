-- Base de données : lieux accessibles (suit le schéma du compte rendu)
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS categorie (
    id_categorie  INTEGER PRIMARY KEY AUTOINCREMENT,
    nom           TEXT NOT NULL UNIQUE          -- restaurant, musée, transport...
);

CREATE TABLE IF NOT EXISTS handicap (
    id_handicap   INTEGER PRIMARY KEY AUTOINCREMENT,
    nom           TEXT NOT NULL UNIQUE          -- moteur, visuel, auditif, cognitif
);

CREATE TABLE IF NOT EXISTS critere (
    id_critere    INTEGER PRIMARY KEY AUTOINCREMENT,
    libelle       TEXT NOT NULL,                -- rampe d'accès, boucle magnétique...
    id_handicap   INTEGER NOT NULL REFERENCES handicap(id_handicap)
);

CREATE TABLE IF NOT EXISTS lieu (
    id_lieu       INTEGER PRIMARY KEY AUTOINCREMENT,
    nom           TEXT NOT NULL,
    adresse       TEXT NOT NULL,
    ville         TEXT NOT NULL,
    code_postal   TEXT NOT NULL,
    latitude      REAL,
    longitude     REAL,
    description   TEXT,
    id_categorie  INTEGER NOT NULL REFERENCES categorie(id_categorie),
    -- D'où vient l'information (pour citer nos sources) :
    source        TEXT NOT NULL DEFAULT 'Saisie manuelle',   -- 'Acceslibre', 'Données de test'...
    id_source     TEXT,                                      -- identifiant chez la source (uuid Acceslibre)
    url_source    TEXT                                       -- lien vers la fiche d'origine
);

-- Un même lieu Acceslibre ne doit être importé qu'une fois
CREATE UNIQUE INDEX IF NOT EXISTS idx_lieu_source ON lieu(source, id_source);

-- Quels critères d'accessibilité un lieu possède (avec une précision éventuelle)
CREATE TABLE IF NOT EXISTS lieu_critere (
    id_lieu     INTEGER NOT NULL REFERENCES lieu(id_lieu) ON DELETE CASCADE,
    id_critere  INTEGER NOT NULL REFERENCES critere(id_critere),
    "precision" TEXT,
    PRIMARY KEY (id_lieu, id_critere)
);

-- Pour plus tard : système collaboratif
CREATE TABLE IF NOT EXISTS utilisateur (
    id_utilisateur  INTEGER PRIMARY KEY AUTOINCREMENT,
    pseudo          TEXT NOT NULL UNIQUE,
    email           TEXT NOT NULL UNIQUE,
    mot_de_passe    TEXT NOT NULL                -- toujours hashé, jamais en clair
);

CREATE TABLE IF NOT EXISTS contribution (
    id_contribution  INTEGER PRIMARY KEY AUTOINCREMENT,
    id_lieu          INTEGER NOT NULL REFERENCES lieu(id_lieu) ON DELETE CASCADE,
    id_utilisateur   INTEGER NOT NULL REFERENCES utilisateur(id_utilisateur),
    commentaire      TEXT,
    date             TEXT NOT NULL DEFAULT (datetime('now')),
    statut           TEXT NOT NULL DEFAULT 'en attente'
);
