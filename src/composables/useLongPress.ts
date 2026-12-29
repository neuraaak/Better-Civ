import { useEventListener } from '@vueuse/core';
import { onScopeDispose, toValue, type MaybeRefOrGetter } from 'vue';

export interface LongPressOptions {
    /** Elements of `target` that answer to the press. */
    selector: string;
    enabled: MaybeRefOrGetter<boolean>;
    onPress: (element: HTMLElement) => void;
    /** Time (ms) the finger has to stay still. */
    delay?: number;
    /** Move (px) that turns the press into a scroll. */
    tolerance?: number;
}

/** Calls `onPress` for a finger held still on a `selector` element, and drops its click. */
export function useLongPress(
    target: MaybeRefOrGetter<HTMLElement | null | undefined>,
    { selector, enabled, onPress, delay = 420, tolerance = 10 }: LongPressOptions
) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let start = { x: 0, y: 0 };
    let pressed = false;

    function cancel() {
        clearTimeout(timer);
        timer = undefined;
    }

    useEventListener(
        target,
        'touchstart',
        event => {
            cancel();
            pressed = false;
            const element = (event.target as Element).closest<HTMLElement>(selector);
            if (!toValue(enabled) || !element || event.touches.length > 1) return;
            start = { x: event.touches[0].clientX, y: event.touches[0].clientY };
            timer = setTimeout(() => {
                timer = undefined;
                pressed = true;
                onPress(element);
            }, delay);
        },
        { passive: true }
    );
    useEventListener(
        target,
        'touchmove',
        event => {
            // The finger still down after the press must not scroll the page behind
            if (pressed && event.cancelable) event.preventDefault();
            if (timer === undefined) return;
            const { clientX, clientY } = event.touches[0];
            if (Math.hypot(clientX - start.x, clientY - start.y) > tolerance) cancel();
        },
        { passive: false }
    );
    useEventListener(target, 'touchend', event => {
        cancel();
        // Without this the browser clicks on what the press has just opened
        if (pressed && event.cancelable) event.preventDefault();
    });
    useEventListener(target, 'touchcancel', cancel);
    // Android opens its own menu on a long press
    useEventListener(target, 'contextmenu', event => {
        if (pressed || timer !== undefined) event.preventDefault();
    });
    onScopeDispose(cancel);
}
