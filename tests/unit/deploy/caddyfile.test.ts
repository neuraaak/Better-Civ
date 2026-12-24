import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { routes } from '@/router';

const caddyfile = readFileSync(resolve(process.cwd(), 'Caddyfile'), 'utf8');

describe('Caddyfile', () => {
    it('serves the app on every client-side route', () => {
        const served = /^\s*@routes path (.+)$/m.exec(caddyfile)?.[1].trim().split(/\s+/);
        // "/" is served from index.html directly; the catch-all is the 404 page.
        const expected = routes
            .map(route => route.path)
            .filter(path => path !== '/' && !path.includes(':'));

        expect(new Set(served)).toEqual(new Set(expected));
    });
});
