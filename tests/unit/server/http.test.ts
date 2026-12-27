// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, request, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { CIVILIZATIONS_PATH, SECURITY_HEADERS, createRequestHandler } from '../../../server/http';

const VERSION = 'c2f03cfa9521fbdd429062d33b4aa6b131711c6960d1887a6fe429179a9e4f48';
const APP_HTML = '<!doctype html><title>Better Civ</title>';

describe('createRequestHandler', () => {
    let directory: string;
    let server: Server;
    let origin: string;
    const civilizations = vi.fn((lang: string) => [{ id: 1, name: `Babylon-${lang}` }]);

    const get = (path: string, init?: RequestInit) => fetch(`${origin}${path}`, init);

    /** Sends `path` exactly as written, without URL normalization. */
    const rawGet = (path: string) =>
        new Promise<{ status: number; body: string }>((done, fail) => {
            const { port } = server.address() as AddressInfo;
            request({ host: '127.0.0.1', port, path }, response => {
                let body = '';
                response.setEncoding('utf8');
                response.on('data', chunk => (body += chunk));
                response.on('end', () => done({ status: response.statusCode ?? 0, body }));
            })
                .on('error', fail)
                .end();
        });

    beforeAll(async () => {
        directory = mkdtempSync(join(tmpdir(), 'better-civ-'));
        const dist = join(directory, 'dist');
        mkdirSync(join(dist, 'assets'), { recursive: true });
        mkdirSync(join(dist, 'img'));
        writeFileSync(join(dist, 'index.html'), APP_HTML);
        writeFileSync(join(dist, 'assets', 'index-abc123.js'), 'console.log(1)');
        writeFileSync(join(dist, 'img', 'favicon.svg'), '<svg/>');
        writeFileSync(join(directory, 'secret.txt'), 'outside dist');

        server = createServer(
            createRequestHandler({ distDir: dist, civ5: { version: VERSION, civilizations } })
        );
        await new Promise<void>(done => server.listen(0, '127.0.0.1', done));
        origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    });

    afterAll(async () => {
        await new Promise(done => server.close(done));
        rmSync(directory, { recursive: true });
    });

    beforeEach(() => civilizations.mockClear());

    describe('pages', () => {
        it.each(['/', '/civilization-5', '/civilization-6', '/civilization-7', '/403'])(
            'loads the app on %s, never cached',
            async path => {
                const response = await get(path);

                expect(response.status).toBe(200);
                expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8');
                expect(response.headers.get('cache-control')).toBe('no-cache');
                expect(await response.text()).toBe(APP_HTML);
            }
        );

        it('accepts a trailing slash on a client route', async () => {
            const response = await get('/civilization-5/');

            expect(response.status).toBe(200);
            expect(await response.text()).toBe(APP_HTML);
        });

        // Raw request paths: `URL` would read what follows `//` as a host name.
        it.each([
            ['//', 200],
            ['/\\', 200],
            ['//civilization-5', 200],
            ['//example.com/civilization-5', 404],
        ])('reads repeated leading slashes as one (%s)', async (path, expected) => {
            const { status, body } = await rawGet(path);

            expect(status).toBe(expected);
            expect(body).toBe(APP_HTML);
        });

        it("loads the app with a 404 status on an unknown path, for the router's not-found page", async () => {
            const response = await get('/terre-inexploree');

            expect(response.status).toBe(404);
            expect(await response.text()).toBe(APP_HTML);
        });

        it('sends the security headers on every response', async () => {
            for (const path of ['/', '/nope', '/health', `${CIVILIZATIONS_PATH}?lang=fr`]) {
                const response = await get(path);
                for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
                    expect(response.headers.get(name), `${name} on ${path}`).toBe(value);
                }
            }
        });

        it('lets the page load nothing but its own scripts and the R2 images', () => {
            const policy = SECURITY_HEADERS['Content-Security-Policy-Report-Only'];

            expect(policy).toContain("script-src 'self';");
            expect(policy).toContain("connect-src 'self';");
            expect(policy).toContain("img-src 'self' data: https://repository.neuraaak.fr;");
            expect(policy).not.toContain('wasm-unsafe-eval');
        });
    });

    describe('static files', () => {
        it('caches the hashed assets for a year', async () => {
            const response = await get('/assets/index-abc123.js');

            expect(response.status).toBe(200);
            expect(response.headers.get('content-type')).toBe('text/javascript; charset=utf-8');
            expect(response.headers.get('cache-control')).toBe(
                'public, max-age=31536000, immutable'
            );
            expect(await response.text()).toBe('console.log(1)');
        });

        it('serves the other public files without a cache rule', async () => {
            const response = await get('/img/favicon.svg');

            expect(response.headers.get('content-type')).toBe('image/svg+xml');
            expect(response.headers.get('cache-control')).toBeNull();
        });

        it('answers a missing asset with the 404 page, never cached for a year', async () => {
            const response = await get('/assets/missing.js');

            expect(response.status).toBe(404);
            expect(response.headers.get('cache-control')).toBe('no-cache');
        });

        it('treats a directory as a missing file', async () => {
            expect((await get('/assets')).status).toBe(404);
        });

        // Raw request paths: `fetch` would normalize the dot segments first.
        it.each([
            '/../secret.txt',
            '/..%2f..%2fsecret.txt',
            '/assets/%2e%2e/%2e%2e/secret.txt',
            '/%00',
            '/%E0%A4%A',
        ])('never reads outside dist/ (%s)', async path => {
            const { status, body } = await rawGet(path);

            expect(status).toBe(404);
            expect(body).toBe(APP_HTML);
        });

        it('answers HEAD with the headers only', async () => {
            const response = await get('/civilization-5', { method: 'HEAD' });

            expect(response.status).toBe(200);
            expect(response.headers.get('content-length')).toBe(String(APP_HTML.length));
            expect(await response.text()).toBe('');
        });

        it('refuses other methods', async () => {
            const response = await get('/', { method: 'POST' });

            expect(response.status).toBe(405);
            expect(response.headers.get('allow')).toBe('GET, HEAD');
        });
    });

    describe('API', () => {
        it('answers the health check', async () => {
            const response = await get('/health');

            expect(response.status).toBe(200);
            expect(await response.text()).toBe('OK');
        });

        it('returns the civilizations of the language, versioned by the database digest', async () => {
            const response = await get(`${CIVILIZATIONS_PATH}?lang=fr`);

            expect(response.status).toBe(200);
            expect(response.headers.get('content-type')).toBe('application/json; charset=utf-8');
            expect(response.headers.get('etag')).toBe(`"${VERSION.slice(0, 16)}-fr"`);
            expect(response.headers.get('cache-control')).toBe('no-cache');
            expect(await response.json()).toEqual([{ id: 1, name: 'Babylon-fr' }]);
        });

        it('queries each language once while the process runs', async () => {
            await get(`${CIVILIZATIONS_PATH}?lang=de`);
            await get(`${CIVILIZATIONS_PATH}?lang=de`);

            expect(civilizations).toHaveBeenCalledTimes(1);
        });

        it('answers 304 to a matching ETag, even one Cloudflare weakened', async () => {
            const etag = `"${VERSION.slice(0, 16)}-fr"`;

            for (const header of [etag, `W/${etag}`, `"other", W/${etag}`]) {
                const response = await get(`${CIVILIZATIONS_PATH}?lang=fr`, {
                    headers: { 'If-None-Match': header },
                });
                expect(response.status, header).toBe(304);
            }
            const stale = await get(`${CIVILIZATIONS_PATH}?lang=fr`, {
                headers: { 'If-None-Match': '"0000000000000000-fr"' },
            });
            expect(stale.status).toBe(200);
        });

        it.each(['', '?lang=', '?lang=xx', '?lang=FR'])(
            'rejects an unknown or missing language (%s)',
            async query => {
                const response = await get(`${CIVILIZATIONS_PATH}${query}`);

                expect(response.status).toBe(400);
                expect(civilizations).not.toHaveBeenCalled();
            }
        );

        it('answers an unknown API path in JSON, not with the app', async () => {
            const response = await get('/api/civ6/civilizations');

            expect(response.status).toBe(404);
            expect(await response.json()).toEqual({ error: 'Not found' });
        });

        it('answers 500 when a query fails', async () => {
            vi.spyOn(console, 'error').mockImplementation(() => {});
            civilizations.mockImplementationOnce(() => {
                throw new Error('database is locked');
            });

            const response = await get(`${CIVILIZATIONS_PATH}?lang=ru`);

            expect(response.status).toBe(500);
            expect(await response.json()).toEqual({ error: 'Internal server error' });
            vi.mocked(console.error).mockRestore();
        });
    });
});

describe('createRequestHandler without a build', () => {
    it('answers the pages with a plain 404 when dist/ is missing', async () => {
        const server = createServer(
            createRequestHandler({
                distDir: join(tmpdir(), 'better-civ-no-dist'),
                civ5: { version: VERSION, civilizations: () => [] },
            })
        );
        await new Promise<void>(done => server.listen(0, '127.0.0.1', done));
        const { port } = server.address() as AddressInfo;

        const response = await fetch(`http://127.0.0.1:${port}/civilization-5`);

        expect(response.status).toBe(404);
        expect(await response.text()).toBe('Not Found');
        await new Promise(done => server.close(done));
    });
});
