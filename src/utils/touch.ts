/** Duration (ms) of the slide that ends a gesture; matches the stylesheets. */
const SETTLE_DURATION = 280;

/** No slide to wait for when the visitor asks for reduced motion. */
export function settleDuration(): number {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : SETTLE_DURATION;
}

/** Short tick under the finger. Android only: Safari has no vibration. */
export function hapticTick(): void {
    navigator.vibrate?.(8);
}
