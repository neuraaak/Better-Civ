import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope, nextTick, ref, type EffectScope } from 'vue';
import { useBackToClose } from '@/composables/useBackToClose';

describe('useBackToClose', () => {
    let scope: EffectScope;
    const open = ref(false);
    const close = vi.fn(() => (open.value = false));
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => {});

    beforeEach(() => {
        vi.clearAllMocks();
        open.value = false;
        scope = effectScope();
        scope.run(() => useBackToClose(open, close));
    });
    afterEach(() => scope.stop());

    const pressBack = () => window.dispatchEvent(new PopStateEvent('popstate'));

    it('closes on the back button, keeping the state of the router', async () => {
        window.history.replaceState({ position: 4 }, '');
        const entries = window.history.length;
        open.value = true;
        await nextTick();
        expect(window.history).toHaveLength(entries + 1);
        expect(window.history.state).toEqual({ position: 4 });

        pressBack();
        await nextTick();
        expect(close).toHaveBeenCalledTimes(1);
        expect(back).not.toHaveBeenCalled();
    });

    it('removes its entry when the overlay closes another way', async () => {
        open.value = true;
        await nextTick();
        open.value = false;
        await nextTick();
        expect(back).toHaveBeenCalledTimes(1);

        pressBack();
        expect(close).not.toHaveBeenCalled();
    });
});
