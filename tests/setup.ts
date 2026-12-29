import '@testing-library/jest-dom';
import { beforeEach } from 'vitest';

// The tests read the French copy: start each one as a first visit from a French browser
if (typeof window !== 'undefined') {
    beforeEach(() => {
        localStorage.clear();
        Object.defineProperty(navigator, 'languages', { value: ['fr-FR'], configurable: true });
    });
}
