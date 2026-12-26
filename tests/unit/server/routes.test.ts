import { describe, expect, it } from 'vitest';
import { routes } from '@/router';
import { CLIENT_ROUTES } from '../../../server/http';

describe('server client routes', () => {
    it('load the app on every route of the router', () => {
        // "/" is served directly; the catch-all is the not-found page.
        const expected = routes
            .map(route => route.path)
            .filter(path => path !== '/' && !path.includes(':'));

        expect(new Set(CLIENT_ROUTES)).toEqual(new Set(expected));
    });
});
