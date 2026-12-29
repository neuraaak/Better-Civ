/**
 * Civ V queries against the published SQLite database. The server runs them
 * once per language and answers in the DTO shape of `src/api/civApi.ts`, with
 * every icon pointing at the R2 WebP mirror.
 */
import type { DatabaseSync } from 'node:sqlite';
import type { CivApiDto, YieldDto } from '../src/api/civApi.ts';
import type { Lang } from '../src/i18n/languages.ts';

// CONSTANTS
// ##############
/** Icon URLs are stored as published upstream; the R2 mirror serves WebP. */
const UPSTREAM_IMAGE_BASE = 'https://eyefyre.github.io/civvapi/images/';

// CivVAPI publishes these two unique units under `specialists/`, a family that
// carries no icon, so the database holds none. The assets are ours, not
// upstream: see `.scripts/db/civ5/assets/`. Listed one by one rather than
// derived from the code, so a future upstream gap renders nothing instead of a
// broken image.
const LOCAL_ICONS: Readonly<Record<string, string>> = {
    'specialists/khan': 'unit_icons/khan.webp',
    'specialists/merchant_of_venice': 'unit_icons/merchant_of_venice.webp',
};

// CivVAPI never links an improvement to the civilization it belongs to
// (`required_civ` is null on every row), so the pairs are listed here, by
// entity code rather than by name, which no translation changes.
const CIVILIZATION_IMPROVEMENTS: Readonly<Record<string, string>> = {
    'civilizations/brazil': 'improvements/brazilwood_camp',
    'civilizations/france': 'improvements/chateau',
    'civilizations/morocco': 'improvements/kasbah',
    'civilizations/polynesia': 'improvements/moai',
    'civilizations/portugal': 'improvements/feitoria',
    'civilizations/the_inca': 'improvements/terrace_farm',
    'civilizations/the_netherlands': 'improvements/polder',
};

const CIVILIZATIONS_SQL = `
    SELECT e.id AS entity_id, e.source_id AS id, e.code AS code, t.name AS name, c.icon AS icon,
           t.dawn_of_man AS dawn_of_man,
           l.name AS leader_name, l.icon AS leader_icon, l.subtitle AS subtitle,
           l.trait_name AS trait_name, l.trait_effect AS trait_effect,
           l.historical_heading AS historical_heading, l.historical_text AS historical_text
    FROM civilizations c
    JOIN entities e ON e.id = c.entity_id
    JOIN translations t ON t.entity_id = c.entity_id AND t.language = $lang
    LEFT JOIN civilization_leaders l ON l.civilization_id = c.entity_id AND l.language = $lang
    ORDER BY e.source_id`;

// A unit, a building and an improvement all unlock through `tech_unlocks`; an
// entity that several technologies unlock keeps the first one in source order.
const TECH_SQL = `(SELECT tt.name FROM tech_unlocks tu
        JOIN entities te ON te.id = tu.tech_id
        JOIN translations tt ON tt.entity_id = tu.tech_id AND tt.language = $lang
        WHERE tu.entity_id = %s ORDER BY te.source_id, te.id LIMIT 1) AS tech`;

const UNIQUE_UNITS_SQL = `
    SELECT u.civilization_id AS civilization_id, t.name AS name, e.code AS code,
           (SELECT icon FROM units WHERE entity_id = u.unit_id) AS icon,
           (SELECT cost FROM units WHERE entity_id = u.unit_id) AS cost,
           (SELECT movement FROM units WHERE entity_id = u.unit_id) AS movement,
           t.game_info AS description, t.strategy AS strategy,
           ${TECH_SQL.replace('%s', 'u.unit_id')}
    FROM civilization_unique_units u
    JOIN entities e ON e.id = u.unit_id
    JOIN translations t ON t.entity_id = u.unit_id AND t.language = $lang
    ORDER BY e.source_id, e.id`;

const UNIQUE_BUILDINGS_SQL = `
    SELECT u.civilization_id AS civilization_id, t.name AS name, e.code AS code,
           b.icon AS icon, b.cost AS cost, b.gold_maintenance AS upkeep,
           t.game_info AS description, t.strategy AS strategy,
           ${TECH_SQL.replace('%s', 'u.building_id')}
    FROM civilization_unique_buildings u
    JOIN buildings b ON b.entity_id = u.building_id
    JOIN entities e ON e.id = u.building_id
    JOIN translations t ON t.entity_id = u.building_id AND t.language = $lang
    ORDER BY e.source_id, e.id`;

const IMPROVEMENTS_SQL = `
    SELECT e.code AS code, t.name AS name, i.icon AS icon,
           t.game_info AS description, t.strategy AS strategy,
           ${TECH_SQL.replace('%s', 'i.entity_id')}
    FROM improvements i
    JOIN entities e ON e.id = i.entity_id
    JOIN translations t ON t.entity_id = i.entity_id AND t.language = $lang`;

const YIELDS_SQL = `
    SELECT e.code AS code, y.yield_type AS type, y.amount AS amount
    FROM entity_yields y
    JOIN entities e ON e.id = y.entity_id
    ORDER BY y.yield_type`;

const IMPROVEMENT_TERRAINS_SQL = `
    SELECT e.code AS code, t.name AS name
    FROM improvement_buildable_terrains b
    JOIN entities e ON e.id = b.improvement_id
    JOIN entities te ON te.id = b.terrain_id
    JOIN translations t ON t.entity_id = b.terrain_id AND t.language = $lang
    ORDER BY te.type, te.source_id, te.id`;

// TYPES
// ##############
type Row = Record<string, unknown>;

interface UniqueItem {
    name: string;
    icon: string;
    description?: string;
    strategy?: string;
    tech?: string;
    cost?: number;
    movement?: number;
    upkeep?: number;
    yields?: YieldDto[];
    terrains?: string[];
}

export interface Civ5Repository {
    civilizations(lang: Lang): CivApiDto[];
}

// FUNCTIONS
// ##############
/** Rewrites an upstream `.png` icon URL to its R2 `.webp` mirror under `artifactBase`. */
export function assetUrl(url: string | null | undefined, artifactBase: string): string {
    if (!url) return '';
    if (!url.startsWith(UPSTREAM_IMAGE_BASE)) return url;
    const path = url.slice(UPSTREAM_IMAGE_BASE.length).replace(/\.png$/, '.webp');
    return `${artifactBase}/images/${path}`;
}

/** Icon of an entity the upstream API leaves without one, if we supply it. */
export function localIconUrl(code: string | null | undefined, artifactBase: string): string {
    const path = code ? LOCAL_ICONS[code] : undefined;
    return path === undefined ? '' : `${artifactBase}/images/${path}`;
}

/** `null` and non-numeric columns become `undefined`: an absent row, not a zero. */
function optionalNumber(value: unknown): number | undefined {
    return typeof value === 'number' ? value : undefined;
}

function optionalText(value: unknown): string | undefined {
    return typeof value === 'string' && value ? value : undefined;
}

/**
 * Opens the queries on `database`. Icons of the result point at `artifactBase`,
 * the R2 folder that mirrors the upstream images.
 */
export function createCiv5Repository(database: DatabaseSync, artifactBase: string): Civ5Repository {
    const rows = (sql: string, params: Record<string, string> = {}): Row[] =>
        database.prepare(sql).all(params) as Row[];

    function itemOf(
        row: Row,
        yields: Map<string, YieldDto[]>,
        terrains?: Map<string, string[]>
    ): UniqueItem {
        const code = row.code as string | undefined;
        return {
            // A name is TEXT in the schema; anything else is a corrupt row, not a label.
            name: typeof row.name === 'string' ? row.name : '',
            // Upstream leaves the `specialists/` unique units without an icon.
            icon:
                assetUrl(row.icon as string | null, artifactBase) ||
                localIconUrl(code, artifactBase),
            description: optionalText(row.description),
            strategy: optionalText(row.strategy),
            tech: optionalText(row.tech),
            cost: optionalNumber(row.cost),
            movement: optionalNumber(row.movement),
            upkeep: optionalNumber(row.upkeep),
            yields: code ? yields.get(code) : undefined,
            terrains: code ? terrains?.get(code) : undefined,
        };
    }

    function groupByCivilization(
        sql: string,
        lang: Lang,
        yields: Map<string, YieldDto[]>
    ): Map<number, UniqueItem[]> {
        const grouped = new Map<number, UniqueItem[]>();
        for (const row of rows(sql, { $lang: lang })) {
            const key = Number(row.civilization_id);
            const items = grouped.get(key) ?? [];
            items.push(itemOf(row, yields));
            grouped.set(key, items);
        }
        return grouped;
    }

    /** Yields of every entity that has some, keyed by entity code. */
    function yieldsByCode(): Map<string, YieldDto[]> {
        const grouped = new Map<string, YieldDto[]>();
        for (const row of rows(YIELDS_SQL)) {
            const code = String(row.code);
            const list = grouped.get(code) ?? [];
            list.push({ type: String(row.type), amount: Number(row.amount) });
            grouped.set(code, list);
        }
        return grouped;
    }

    /** The unique improvement of each civilization, keyed by civilization code. */
    function improvementsByCivilization(
        lang: Lang,
        yields: Map<string, YieldDto[]>
    ): Map<string, UniqueItem> {
        const terrains = new Map<string, string[]>();
        for (const row of rows(IMPROVEMENT_TERRAINS_SQL, { $lang: lang })) {
            const code = String(row.code);
            terrains.set(code, [...(terrains.get(code) ?? []), String(row.name)]);
        }
        const byCode = new Map<string, UniqueItem>();
        for (const row of rows(IMPROVEMENTS_SQL, { $lang: lang })) {
            byCode.set(String(row.code), itemOf(row, yields, terrains));
        }
        const byCivilization = new Map<string, UniqueItem>();
        for (const [civilization, improvement] of Object.entries(CIVILIZATION_IMPROVEMENTS)) {
            const item = byCode.get(improvement);
            if (item) byCivilization.set(civilization, item);
        }
        return byCivilization;
    }

    return {
        civilizations(lang) {
            const yields = yieldsByCode();
            const units = groupByCivilization(UNIQUE_UNITS_SQL, lang, yields);
            const buildings = groupByCivilization(UNIQUE_BUILDINGS_SQL, lang, yields);
            const improvements = improvementsByCivilization(lang, yields);

            return rows(CIVILIZATIONS_SQL, { $lang: lang })
                .filter(row => Number.isInteger(row.id) && typeof row.name === 'string')
                .map(row => {
                    const entityId = Number(row.entity_id);
                    const leaderText = row.historical_text as string | null;
                    // CivVAPI gives a civilization no `historical_info` of its own; its
                    // only prose is the game's Dawn of Man intro, which the panel's
                    // history section shows.
                    const dawnOfMan = row.dawn_of_man as string | null;
                    return {
                        id: Number(row.id),
                        name: String(row.name),
                        icon: assetUrl(row.icon as string | null, artifactBase),
                        historical_info: dawnOfMan ? [{ text: dawnOfMan }] : [],
                        leader: {
                            name: (row.leader_name as string | null) ?? undefined,
                            icon: assetUrl(row.leader_icon as string | null, artifactBase),
                            subtitle: (row.subtitle as string | null) ?? undefined,
                            trait: {
                                name: (row.trait_name as string | null) ?? undefined,
                                effect: (row.trait_effect as string | null) ?? undefined,
                            },
                            historical_info: leaderText
                                ? [
                                      {
                                          heading:
                                              (row.historical_heading as string | null) ??
                                              undefined,
                                          text: leaderText,
                                      },
                                  ]
                                : [],
                        },
                        unique_units: units.get(entityId) ?? [],
                        unique_buildings: buildings.get(entityId) ?? [],
                        unique_improvements: [improvements.get(String(row.code))].filter(
                            (item): item is UniqueItem => item !== undefined
                        ),
                    };
                });
        },
    };
}
