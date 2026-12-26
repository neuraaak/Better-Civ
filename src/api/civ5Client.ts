/**
 * Civ V data source: the server's `/api/civ5/civilizations` endpoint. The server
 * reads the published SQLite database and answers in the DTO shape of
 * `civApi.ts`, so the browser no longer downloads the database itself.
 */
import type { Lang } from '../i18n/languages';
import type { CivApiDto } from './civApi';

// CONSTANTS
// ##############
export const CIVILIZATIONS_ENDPOINT = '/api/civ5/civilizations';

// FUNCTIONS
// ##############
/** Loads the civilization list of `lang`; a failed or malformed answer throws. */
export async function fetchCivilizations(lang: Lang, signal?: AbortSignal): Promise<CivApiDto[]> {
    const response = await fetch(`${CIVILIZATIONS_ENDPOINT}?lang=${encodeURIComponent(lang)}`, {
        signal,
        headers: { Accept: 'application/json' },
    });
    if (!response.ok) throw new Error(`Civilizations request failed with HTTP ${response.status}`);
    const payload: unknown = await response.json();
    if (!Array.isArray(payload)) {
        throw new TypeError('Unexpected civilizations payload: expected an array');
    }
    return payload as CivApiDto[];
}
