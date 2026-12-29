import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useAppStore } from '@/stores/app';

describe('useAppStore', () => {
    beforeEach(() => {
        setActivePinia(createPinia());
    });

    it('starts in French with the detail panel closed', () => {
        const store = useAppStore();

        expect(store.lang).toBe('fr');
        expect(store.selectedCivId).toBeNull();
        expect(store.detailOpen).toBe(false);
    });

    it('changes the language', () => {
        const store = useAppStore();

        store.setLanguage('zh');

        expect(store.lang).toBe('zh');
    });

    describe('initial language', () => {
        const browserLanguages = (...languages: string[]) =>
            Object.defineProperty(navigator, 'languages', { value: languages, configurable: true });
        /** A new store, as after a page reload. */
        const reload = () => {
            setActivePinia(createPinia());
            return useAppStore();
        };

        afterEach(() => {
            vi.restoreAllMocks();
        });

        it.each([
            [['en-US', 'en'], 'en'],
            [['ja'], 'jp'],
            [['ko-KR'], 'kr'],
            [['zh-Hant-TW'], 'zh'],
            [['pt-BR', 'es-ES', 'en'], 'es'],
            [['pt-BR'], 'fr'],
            [[], 'fr'],
        ])('follows the browser languages %j on a first visit: %s', (languages, expected) => {
            browserLanguages(...languages);

            expect(reload().lang).toBe(expected);
        });

        it('keeps the chosen language after a reload, over the browser one', () => {
            browserLanguages('en-US');
            reload().setLanguage('de');

            expect(reload().lang).toBe('de');
        });

        it('ignores a stored value that is not an offered language', () => {
            localStorage.setItem('better-civ:lang', 'tlh');

            expect(reload().lang).toBe('fr');
        });

        it('still works when the storage is unavailable', () => {
            const blocked = () => {
                throw new DOMException('denied', 'SecurityError');
            };
            vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
            vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
            browserLanguages('it-IT');

            const store = reload();
            expect(store.lang).toBe('it');
            store.setLanguage('pl');
            expect(store.lang).toBe('pl');
        });
    });

    it('opens, navigates and closes the detail panel', () => {
        const store = useAppStore();

        store.openDetail(3);
        expect(store.selectedCivId).toBe(3);
        expect(store.detailOpen).toBe(true);

        store.selectCiv(4);
        expect(store.selectedCivId).toBe(4);
        expect(store.detailOpen).toBe(true);

        store.closeDetail();
        expect(store.detailOpen).toBe(false);
        // Kept so the panel content stays during the closing animation
        expect(store.selectedCivId).toBe(4);
    });
});
