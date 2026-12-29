import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope, ref, type EffectScope } from 'vue';
import { useLongPress } from '@/composables/useLongPress';
import { touch } from '../touch';

describe('useLongPress', () => {
    let scope: EffectScope;
    let list: HTMLElement;
    let card: HTMLElement;
    const enabled = ref(true);
    const onPress = vi.fn();

    beforeEach(() => {
        vi.useFakeTimers();
        vi.clearAllMocks();
        enabled.value = true;
        list = document.createElement('div');
        list.innerHTML = '<article class="card"><button></button></article>';
        card = list.querySelector('.card')!;
        scope = effectScope();
        scope.run(() => useLongPress(list, { selector: '.card', enabled, onPress }));
    });
    afterEach(() => {
        scope.stop();
        vi.useRealTimers();
    });

    it('fires after 420 ms and drops the click that would follow', () => {
        touch(card.firstElementChild!, 'touchstart', [50, 50]);
        vi.advanceTimersByTime(419);
        expect(onPress).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);
        expect(onPress).toHaveBeenCalledWith(card);
        expect(touch(card, 'touchend').defaultPrevented).toBe(true);
    });

    it('leaves a tap alone', () => {
        touch(card, 'touchstart', [50, 50]);
        expect(touch(card, 'touchend').defaultPrevented).toBe(false);
        vi.advanceTimersByTime(500);
        expect(onPress).not.toHaveBeenCalled();
    });

    it('gives way to a scroll, not to a trembling finger', () => {
        touch(card, 'touchstart', [50, 50]);
        touch(card, 'touchmove', [50, 65]);
        vi.advanceTimersByTime(500);
        expect(onPress).not.toHaveBeenCalled();

        touch(card, 'touchstart', [50, 50]);
        touch(card, 'touchmove', [53, 55]);
        vi.advanceTimersByTime(500);
        expect(onPress).toHaveBeenCalledTimes(1);
    });

    it('stays quiet when disabled and off the elements', () => {
        touch(list, 'touchstart', [50, 50]);
        vi.advanceTimersByTime(500);
        enabled.value = false;
        touch(card, 'touchstart', [50, 50]);
        vi.advanceTimersByTime(500);
        expect(onPress).not.toHaveBeenCalled();
    });
});
