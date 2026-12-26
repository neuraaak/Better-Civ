// @vitest-environment node
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { assetUrl, createCiv5Repository, localIconUrl } from '../../../server/civ5';
import { createFixtureDatabase } from './fixture';

const R2 = 'https://repository.neuraaak.fr/better-civ/civilization-5';
const UPSTREAM = 'https://eyefyre.github.io/civvapi/images';

describe('assetUrl', () => {
    it('mirrors an upstream png onto the R2 webp tree', () => {
        expect(assetUrl(`${UPSTREAM}/civ_icons/babylon.png`, R2)).toBe(
            `${R2}/images/civ_icons/babylon.webp`
        );
    });

    it('keeps a foreign URL untouched and maps a missing icon to an empty string', () => {
        expect(assetUrl('https://example.com/a.png', R2)).toBe('https://example.com/a.png');
        expect(assetUrl(null, R2)).toBe('');
    });
});

describe('localIconUrl', () => {
    it('supplies the icon of the two unique units CivVAPI files as specialists', () => {
        expect(localIconUrl('specialists/khan', R2)).toBe(`${R2}/images/unit_icons/khan.webp`);
        expect(localIconUrl('specialists/merchant_of_venice', R2)).toBe(
            `${R2}/images/unit_icons/merchant_of_venice.webp`
        );
    });

    it('leaves any other entity without an icon rather than guessing one', () => {
        expect(localIconUrl('units/samurai', R2)).toBe('');
        expect(localIconUrl(undefined, R2)).toBe('');
    });
});

describe('createCiv5Repository', () => {
    let directory: string;
    let database: DatabaseSync;

    beforeAll(() => {
        directory = mkdtempSync(join(tmpdir(), 'better-civ-'));
        const path = join(directory, 'civilization-5.sqlite');
        createFixtureDatabase(path);
        database = new DatabaseSync(path, { readOnly: true });
    });

    afterAll(() => {
        database.close();
        rmSync(directory, { recursive: true });
    });

    it('returns every civilization of the language in source order, with R2 icons', () => {
        const [babylon, inca, mongolia] = createCiv5Repository(database, R2).civilizations('fr');

        expect(babylon).toEqual({
            id: 1,
            name: 'Babylone',
            icon: `${R2}/images/civ_icons/babylon.webp`,
            historical_info: [{ text: 'Ô Nabuchodonosor, roi de Babylone' }],
            leader: {
                name: 'Nabuchodonosor II',
                icon: `${R2}/images/leader_icons/nebuchadnezzar.webp`,
                subtitle: 'Roi de Babylone',
                trait: { name: 'Ingéniosité', effect: 'Un grand scientifique' },
                historical_info: [{ heading: 'Histoire', text: 'Il régna.' }],
            },
            unique_units: [
                {
                    name: 'Archer babylonien',
                    icon: `${R2}/images/unit_icons/bowman.webp`,
                    description: 'Tire de loin',
                    tech: "Tir à l'arc",
                    cost: 40,
                    movement: 2,
                },
            ],
            unique_buildings: [
                {
                    name: 'Bibliothèque royale',
                    icon: `${R2}/images/building_icons/royal_library.webp`,
                    strategy: 'À construire tôt',
                    tech: 'Écriture',
                    cost: 75,
                    upkeep: 1,
                    yields: [{ type: 'science', amount: 1 }],
                },
            ],
            unique_improvements: [],
        });
        expect(inca.unique_improvements).toEqual([
            {
                name: 'Ferme en terrasse',
                icon: `${R2}/images/improvement_icons/terrace_farm.webp`,
                yields: [{ type: 'food', amount: 1 }],
                terrains: ['Colline'],
            },
        ]);
        expect(mongolia.icon).toBe('');
        expect(mongolia.unique_units).toEqual([
            { name: 'Khan', icon: `${R2}/images/unit_icons/khan.webp` },
        ]);
    });

    it('leaves the leader empty when the language has no leader row', () => {
        const inca = createCiv5Repository(database, R2).civilizations('fr')[1];

        expect(inca.leader).toEqual({ icon: '', trait: {}, historical_info: [] });
        expect(inca.historical_info).toEqual([]);
    });

    it('keeps only the civilizations translated into the requested language', () => {
        const civilizations = createCiv5Repository(database, R2).civilizations('en');

        expect(civilizations.map(civilization => civilization.name)).toEqual(['Babylon']);
        // The unit has no English name: it is left out rather than shown untitled.
        expect(civilizations[0].unique_units).toEqual([]);
    });
});
