/**
 * A small Civ V database built from the real schema: Babylon (unique unit,
 * unique building, leader), the Inca (unique improvement, no leader row) and
 * Mongolia (Khan, a unique unit CivVAPI files as a specialist, without icon).
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const UPSTREAM = 'https://eyefyre.github.io/civvapi/images';

const FIXTURE_SQL = `
    INSERT INTO entities (id, type, code, source_id) VALUES
        (1, 'civilizations', 'civilizations/babylon', 1),
        (2, 'civilizations', 'civilizations/the_inca', 2),
        (3, 'civilizations', 'civilizations/mongolia', 3),
        (10, 'units', 'units/bowman', 100),
        (11, 'specialists', 'specialists/khan', 101),
        (20, 'buildings', 'buildings/royal_library', 200),
        (30, 'improvements', 'improvements/terrace_farm', 300),
        (40, 'terrains', 'terrains/hill', 400),
        (50, 'techs', 'techs/writing', 500),
        (51, 'techs', 'techs/archery', 501);

    INSERT INTO civilizations (entity_id, icon) VALUES
        (1, '${UPSTREAM}/civ_icons/babylon.png'),
        (2, '${UPSTREAM}/civ_icons/inca.png'),
        (3, NULL);
    INSERT INTO units (entity_id, cost, movement, icon) VALUES
        (10, 40, 2, '${UPSTREAM}/unit_icons/bowman.png');
    INSERT INTO specialists (entity_id) VALUES (11);
    INSERT INTO buildings (entity_id, cost, gold_maintenance, icon) VALUES
        (20, 75, 1, '${UPSTREAM}/building_icons/royal_library.png');
    INSERT INTO improvements (entity_id, nearby_mountain_bonus, required_civ, icon) VALUES
        (30, 1, NULL, '${UPSTREAM}/improvement_icons/terrace_farm.png');
    INSERT INTO terrains (entity_id, combat_modifier, movement_cost, icon) VALUES (40, 25, 2, NULL);
    INSERT INTO techs (entity_id, cost, era, icon) VALUES
        (50, 55, 'ancient', NULL),
        (51, 35, 'ancient', NULL);

    INSERT INTO translations (entity_id, language, name, game_info, strategy, dawn_of_man) VALUES
        (1, 'fr', 'Babylone', NULL, NULL, 'Ô Nabuchodonosor, roi de Babylone'),
        (2, 'fr', 'Incas', NULL, NULL, NULL),
        (3, 'fr', 'Mongolie', NULL, NULL, NULL),
        (10, 'fr', 'Archer babylonien', 'Tire de loin', '', NULL),
        (11, 'fr', 'Khan', NULL, NULL, NULL),
        (20, 'fr', 'Bibliothèque royale', NULL, 'À construire tôt', NULL),
        (30, 'fr', 'Ferme en terrasse', NULL, NULL, NULL),
        (40, 'fr', 'Colline', NULL, NULL, NULL),
        (50, 'fr', 'Écriture', NULL, NULL, NULL),
        (51, 'fr', 'Tir à l''arc', NULL, NULL, NULL),
        (1, 'en', 'Babylon', NULL, NULL, NULL);

    INSERT INTO civilization_leaders (civilization_id, language, name, icon, subtitle,
            trait_name, trait_effect, historical_heading, historical_text) VALUES
        (1, 'fr', 'Nabuchodonosor II', '${UPSTREAM}/leader_icons/nebuchadnezzar.png',
            'Roi de Babylone', 'Ingéniosité', 'Un grand scientifique', 'Histoire', 'Il régna.');
    INSERT INTO civilization_unique_units (civilization_id, unit_id) VALUES (1, 10), (3, 11);
    INSERT INTO civilization_unique_buildings (civilization_id, building_id) VALUES (1, 20);
    INSERT INTO tech_unlocks (tech_id, entity_id) VALUES (51, 10), (50, 20);
    INSERT INTO entity_yields (entity_id, yield_type, amount) VALUES
        (20, 'science', 1),
        (30, 'food', 1);
    INSERT INTO improvement_buildable_terrains (improvement_id, terrain_id) VALUES (30, 40);
`;

/** Writes the fixture database to `path`. */
export function createFixtureDatabase(path: string): void {
    const database = new DatabaseSync(path);
    try {
        // One transaction, for the same reason as in `.scripts/db/civ5/database.ts`.
        database.exec('BEGIN');
        database.exec(readFileSync(resolve('.scripts/db/civ5/schema.sql'), 'utf8'));
        database.exec(FIXTURE_SQL);
        database.exec('COMMIT');
    } finally {
        database.close();
    }
}
