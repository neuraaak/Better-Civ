import '@testing-library/jest-dom';
import { beforeEach } from 'vitest';

// The tests read the French copy: start each one as a first visit from a French browser
if (typeof window !== 'undefined') {
    beforeEach(() => {
        localStorage.clear();
        Object.defineProperty(navigator, 'languages', { value: ['fr-FR'], configurable: true });
    });
}

// jsdom has no modal dialogs: just enough of the API for the components. The focus
// trap and the inert page belong to the browser, so no unit test can cover them.
if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
    const origins = new WeakMap<HTMLDialogElement, Element | null>();
    HTMLDialogElement.prototype.showModal = function () {
        origins.set(this, document.activeElement);
        this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
        this.open = false;
        const origin = origins.get(this);
        if (origin instanceof HTMLElement) origin.focus();
        this.dispatchEvent(new Event('close'));
    };
}
