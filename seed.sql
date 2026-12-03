INSERT INTO categorie (nom) VALUES ('Restaurant'), ('Musée'), ('Transport'), ('Loisirs');
INSERT INTO handicap (nom) VALUES ('Moteur'), ('Visuel'), ('Auditif'), ('Cognitif');

INSERT INTO critere (libelle, id_handicap) VALUES
 ('Rampe d''accès', 1),            -- 1
 ('Ascenseur', 1),                 -- 2
 ('Toilettes adaptées', 1),        -- 3
 ('Place de parking PMR', 1),      -- 4
 ('Bandes podotactiles', 2),       -- 5
 ('Signalétique en braille', 2),   -- 6
 ('Boucle magnétique', 3),         -- 7
 ('Accueil en langue des signes', 3), -- 8
 ('Pictogrammes / FALC', 4);       -- 9

INSERT INTO lieu (nom, adresse, ville, code_postal, latitude, longitude, description, id_categorie, source) VALUES
 ('Musée du Louvre', 'Rue de Rivoli', 'Paris', '75001', 48.8606, 2.3376, 'Grand musée avec parcours adaptés.', 2, 'Données de test'),
 ('Le Bistrot Accessible', '12 rue de la Paix', 'Paris', '75002', 48.8686, 2.3315, 'Restaurant de plain-pied.', 1, 'Données de test'),
 ('Gare de Lyon', 'Place Louis-Armand', 'Paris', '75012', 48.8443, 2.3736, 'Ascenseurs et signalétique adaptée.', 3, 'Données de test'),
 ('Cinéma Les Écrans', '5 avenue Foch', 'Lyon', '69006', 45.7700, 4.8500, 'Cinéma avec boucle magnétique.', 4, 'Données de test');

INSERT INTO lieu_critere (id_lieu, id_critere, "precision") VALUES
 (1, 1, 'Entrée principale'), (1, 2, NULL), (1, 3, NULL), (1, 6, NULL), (1, 7, 'À l''accueil'),
 (2, 1, 'Entrée de plain-pied'), (2, 3, NULL),
 (3, 2, 'Tous les quais'), (3, 5, NULL), (3, 9, NULL),
 (4, 1, NULL), (4, 4, '2 places devant le cinéma'), (4, 7, 'Salles 1 et 2'), (4, 8, 'Sur réservation');
