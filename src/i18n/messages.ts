import type { Lang } from './languages';
import { de } from './locales/de';
import { en } from './locales/en';
import { es } from './locales/es';
import { fr } from './locales/fr';
import { it } from './locales/it';
import { jp } from './locales/jp';
import { kr } from './locales/kr';
import { pl } from './locales/pl';
import { ru } from './locales/ru';
import { zh } from './locales/zh';

// TYPES
// ##############
export interface UiMessages {
    ranking: string;
    civilizations: string;
    heroTitle: string;
    filters: string;
    search: string;
    categories: string;
    all: string;
    results: string;
    byTier: string;
    alphabetical: string;
    noResults: string;
    reset: string;
    details: string;
    openDetails: string;
    previous: string;
    next: string;
    close: string;
    bonus: string;
    leader: string;
    uniqueUnits: string;
    uniqueBuildings: string;
    history: string;
    loading: string;
    loadError: string;
    retry: string;
    /** Subtitle of the brand in the header. */
    tagline: string;
    /** Accessible name of the language selector. */
    language: string;
    /** Accessible name of the tier filter group. */
    tiers: string;
    /** Accessible name of the game navigation in the header. */
    games: string;
    /** Tooltip of the disabled game tabs. */
    comingSoon: string;
    /** Label of the button that opens the filter panel. */
    filtersButton: string;
    /** Heading of the category group in the filter panel. */
    category: string;
    /** Hint explaining the include / exclude buttons of the category tiles. */
    categoryHint: string;
    /** Heading of the tier group and kind of a tier pill. */
    tier: string;
    /** Hint explaining that several tiers can be picked. */
    tierHint: string;
    /** Short reset button of the filter panel. */
    resetShort: string;
    /** Closing button of the filter panel; `{count}` is replaced by the result count. */
    showResults: string;
    /** Include button of a category tile and kind of an included pill. */
    include: string;
    /** Exclude button of a category tile and kind of an excluded pill. */
    exclude: string;
    /** Removes every active filter pill. */
    clearAll: string;
    /** Singular of `results`. */
    result: string;
    /** Visible label of the alphabetical toggle; `alphabetical` stays its accessible name. */
    alphabeticalShort: string;
    /** Accessible name of the × of a filter pill; `{name}` is replaced by the filter. */
    removeFilter: string;
    /** Eyebrow of the home page. */
    homeEyebrow: string;
    /** First line of the home title, followed by `homeTitleAccent`. */
    homeTitle: string;
    /** Second line of the home title, the one carrying the gradient. */
    homeTitleAccent: string;
    /** Paragraph under the home title. */
    homeLede: string;
    /** Heading of the game cards. */
    homeChooseGame: string;
    /** Badge of a game whose tier list is out. */
    homeAvailable: string;
    /** Badge of a game whose tier list is not out yet. */
    homeSoon: string;
    /** Call to action of a game whose tier list is out. */
    homeCtaAvailable: string;
    /** Call to action of a game whose tier list is not out yet. */
    homeCtaSoon: string;
    /** Footer notice of every page. */
    footerDisclaimer: string;
    /** Introduces the sources of the data and icons in the footer. */
    footerSources: string;
    /** Footer link to the licences of the redistributed libraries, fonts and icons. */
    footerLicenses: string;
    /** Footer link to the legal notice and the privacy statement. */
    footerLegal: string;
    /** Decorative caption of the Civilization VII card. */
    homeEraFlow: string;
    /** Eyebrow of the 404 page. */
    notFoundEyebrow: string;
    /** Title of the 404 page. */
    notFoundTitle: string;
    /** Body of the 404 page. */
    notFoundText: string;
    /** Title of the 403 page. */
    forbiddenTitle: string;
    /** Body of the 403 page. */
    forbiddenText: string;
    /** Eyebrow of the pages of the games that are not ranked yet. */
    wipEyebrow: string;
    /** Title of the pages of the games that are not ranked yet. */
    wipTitle: string;
    /** Intro of the Civilization VI page. */
    wipIntroCiv6: string;
    /** Intro of the Civilization VII page. */
    wipIntroCiv7: string;
    /** Eyebrow of the research card. */
    wipResearch: string;
    /** Name of the research; `{game}` is replaced by the game. */
    wipTierList: string;
    /** Unit of the remaining turns, shown in Roman numerals. */
    wipTurnsLeft: string;
    /** State of a finished research stage. */
    wipDone: string;
    /** State of the running research stage. */
    wipInProgress: string;
    /** Title of the blurred tier list preview. */
    wipPreviewLocked: string;
    /** Subtitle of the preview; `{turns}` is replaced by the remaining turns. */
    wipPreviewSub: string;
    /** Link back to the ranked game; `{game}` is replaced by its name. */
    wipBackToDefault: string;
    /** Link back to the default tier list, shown on the status pages. */
    backHome: string;
    /** Link back to the page the visitor came from, shown on the 404 page. */
    backPrevious: string;
    /** Heading of the unique units / buildings / improvements section. */
    uniqueElements: string;
    /** Tab listing the unique units. */
    tabUnits: string;
    /** Tab listing the unique buildings. */
    tabBuildings: string;
    /** Tab listing the unique tile improvements. */
    tabImprovements: string;
    /** Subtitle of a unique unit card. */
    uniqueUnit: string;
    /** Subtitle of a unique building card. */
    uniqueBuilding: string;
    /** Subtitle of a unique tile improvement card. */
    tileImprovement: string;
    /** Production cost of a unit. */
    statProduction: string;
    /** Movement points of a unit. */
    statMovement: string;
    /** Technology that unlocks the item. */
    statTechnology: string;
    /** Production cost of a building or an improvement. */
    statCost: string;
    /** Gold maintenance of a building. */
    statUpkeep: string;
    /** Unit of the gold maintenance. */
    goldPerTurn: string;
    /** Label of the yield chips of a building or an improvement. */
    yieldsLabel: string;
    /** Label of the terrain chips of an improvement. */
    terrainsLabel: string;
    /** Label of the collapsible strategy row of an item. */
    strategyTips: string;
    /** Food yield; culture, faith, science and production reuse the names of `tags`. */
    yieldFood: string;
    /** Gold yield. */
    yieldGold: string;
    /** Happiness yield. */
    yieldHappiness: string;
}

export interface HomeGameMessages {
    /** Era the card's styling quotes ("Antiquity"). */
    era: string;
    /** One-line pitch of the game. */
    line: string;
}

export interface StageMessages {
    /** Stage name, replaced by its state once the stage is running or done. */
    key: string;
    /** One-line description of the stage. */
    label: string;
}

export interface TierMessages {
    /** Short tier name shown in headings ("Tier S"). */
    label: string;
    /** Rank title shown next to the badge ("Légende"). */
    rank: string;
    /** One-line description of the tier. */
    sub: string;
}

export interface Messages {
    ui: UiMessages;
    /** Category names indexed by tag id (see data/taxonomy.ts). */
    tags: readonly string[];
    /** Tier copy indexed by tier id (see data/taxonomy.ts). */
    tiers: readonly TierMessages[];
    /** The four research stages of a game that is not ranked yet, in order. */
    wipStages: readonly StageMessages[];
    /** Home card copy, in the order of data/games.ts. */
    homeGames: readonly HomeGameMessages[];
}

// CONSTANTS
// ##############
/** Every translated string of the interface: one file per language in locales/. */
export const MESSAGES: Record<Lang, Messages> = { en, de, es, fr, it, jp, kr, pl, ru, zh };

// FUNCTIONS
// ##############
export function messages(lang: Lang): Messages {
    return MESSAGES[lang];
}
