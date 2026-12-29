import type { Lang } from './languages';
import { en } from './legal/en';
import { fr } from './legal/fr';

/**
 * Copy of the legal notice. French is the reference text, English its
 * translation; the other languages of the selector fall back to English.
 */

// TYPES
// ##############
interface LegalLink {
    label: string;
    href: string;
}

export interface LegalSection {
    heading: string;
    paragraphs: readonly string[];
    links?: readonly LegalLink[];
}

export interface LegalText {
    /** Language the text is really written in. */
    lang: 'fr' | 'en';
    title: string;
    sections: readonly LegalSection[];
}

// FUNCTIONS
// ##############
export function legalText(lang: Lang): LegalText {
    return lang === 'fr' ? fr : en;
}
