/**
 * Mutable application state: current language and detail-panel selection.
 * Static reference data lives in src/data and translations in src/i18n.
 */
import { defineStore } from 'pinia';
import { ref } from 'vue';
import { DEFAULT_LANG, isLang, matchLang, type Lang } from '../i18n/languages';

const LANG_STORAGE_KEY = 'better-civ:lang';

/** The language picked on an earlier visit, then the browser's, then the default. */
function initialLang(): Lang {
    try {
        const stored = localStorage.getItem(LANG_STORAGE_KEY);
        if (stored && isLang(stored)) return stored;
    } catch {
        // Storage blocked by the browser: the choice only lasts for the visit
    }
    return matchLang(navigator.languages) ?? DEFAULT_LANG;
}

export const useAppStore = defineStore('app', () => {
    const lang = ref<Lang>(initialLang());
    /** Civilization shown in the detail panel; kept after closing for the exit animation. */
    const selectedCivId = ref<number | null>(null);
    const detailOpen = ref(false);

    function setLanguage(next: Lang): void {
        lang.value = next;
        try {
            localStorage.setItem(LANG_STORAGE_KEY, next);
        } catch {
            // See initialLang
        }
    }
    function openDetail(civId: number): void {
        selectedCivId.value = civId;
        detailOpen.value = true;
    }
    function selectCiv(civId: number): void {
        selectedCivId.value = civId;
    }
    function closeDetail(): void {
        detailOpen.value = false;
    }

    return { lang, selectedCivId, detailOpen, setLanguage, openDetail, selectCiv, closeDetail };
});
