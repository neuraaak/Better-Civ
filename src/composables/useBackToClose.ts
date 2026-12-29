import { useEventListener } from '@vueuse/core';
import { toValue, watch, type MaybeRefOrGetter } from 'vue';

/**
 * Lets the back button or gesture of the phone close an overlay instead of leaving
 * the page: opening it adds a history entry, closing it another way removes the entry.
 */
export function useBackToClose(open: MaybeRefOrGetter<boolean>, close: () => void) {
    let entryAdded = false;

    watch(
        () => toValue(open),
        isOpen => {
            if (isOpen === entryAdded) return;
            entryAdded = isOpen;
            // The router keeps its own fields in the state: carry them over
            if (isOpen) window.history.pushState({ ...window.history.state }, '');
            else window.history.back();
        }
    );
    useEventListener(window, 'popstate', () => {
        if (!entryAdded) return;
        entryAdded = false;
        close();
    });
}
