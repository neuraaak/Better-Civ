// @vitest-environment node
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    DATABASE_FILE,
    MANIFEST_FILE,
    parseManifest,
    prepareDatabase,
    sha256Hex,
    type FetchLike,
} from '../../../server/database';

const BASE = 'https://r2.example/better-civ/civilization-5';
const encoder = new TextEncoder();

function published(content: string) {
    const bytes = encoder.encode(content);
    return {
        bytes,
        manifest: { schema_version: 2, size_bytes: bytes.byteLength, sha256: sha256Hex(bytes) },
    };
}

/** A fake R2 that serves `database` and `manifest`, or fails with `status`. */
function fakeR2(files: { manifest?: unknown; bytes?: Uint8Array<ArrayBuffer> }, status = 200) {
    return vi.fn<FetchLike>(async url => {
        if (status !== 200) return new Response('error', { status });
        if (url === `${BASE}/${MANIFEST_FILE}`) return Response.json(files.manifest);
        if (url === `${BASE}/${DATABASE_FILE}`) return new Response(files.bytes);
        return new Response('not found', { status: 404 });
    });
}

describe('parseManifest', () => {
    it('accepts the published manifest and keeps only the fields it checks', () => {
        const { manifest } = published('db');

        expect(parseManifest({ ...manifest, dataset_version: 'civvapi-v1' })).toEqual(manifest);
    });

    it.each([
        { schema_version: 1, size_bytes: 1, sha256: 'a'.repeat(64) },
        { schema_version: 2, size_bytes: 1.5, sha256: 'a'.repeat(64) },
        { schema_version: 2, size_bytes: 1, sha256: 'not-a-digest' },
        { schema_version: 2, size_bytes: 1 },
        null,
    ])('rejects an unusable manifest (%s)', payload => {
        expect(() => parseManifest(payload)).toThrow(TypeError);
    });
});

describe('prepareDatabase', () => {
    let dataDir: string;
    const log = vi.fn();

    beforeEach(() => {
        dataDir = mkdtempSync(join(tmpdir(), 'better-civ-'));
        log.mockReset();
    });

    afterEach(() => rmSync(dataDir, { recursive: true }));

    const prepare = (fetch: FetchLike) =>
        prepareDatabase({ dataDir, artifactBase: BASE, fetch, log });

    /** Leaves a cached copy of `content` in the data directory. */
    function cache(content: string) {
        const { bytes, manifest } = published(content);
        writeFileSync(join(dataDir, DATABASE_FILE), bytes);
        writeFileSync(join(dataDir, MANIFEST_FILE), JSON.stringify(manifest));
        return manifest;
    }

    it('downloads the database into an empty data directory, with its manifest', async () => {
        const { bytes, manifest } = published('first');

        const prepared = await prepare(fakeR2({ manifest, bytes }));

        expect(prepared).toEqual({
            path: join(dataDir, DATABASE_FILE),
            manifest,
            source: 'download',
        });
        expect(readFileSync(prepared.path, 'utf8')).toBe('first');
        expect(JSON.parse(readFileSync(join(dataDir, MANIFEST_FILE), 'utf8'))).toEqual(manifest);
    });

    it('creates the data directory when it does not exist yet', async () => {
        const { bytes, manifest } = published('first');
        const nested = join(dataDir, 'nested');

        await prepareDatabase({
            dataDir: nested,
            artifactBase: BASE,
            fetch: fakeR2({ manifest, bytes }),
            log,
        });

        expect(existsSync(join(nested, DATABASE_FILE))).toBe(true);
    });

    it('reuses the cached copy without downloading it when the manifest is unchanged', async () => {
        const manifest = cache('same');
        const fetch = fakeR2({ manifest, bytes: encoder.encode('never read') });

        const prepared = await prepare(fetch);

        expect(prepared.source).toBe('cache');
        expect(fetch).toHaveBeenCalledTimes(1);
        expect(fetch).toHaveBeenCalledWith(`${BASE}/${MANIFEST_FILE}`, expect.anything());
    });

    it('replaces the cached copy when R2 publishes a new database', async () => {
        cache('old');
        const { bytes, manifest } = published('new');

        const prepared = await prepare(fakeR2({ manifest, bytes }));

        expect(prepared.source).toBe('download');
        expect(readFileSync(prepared.path, 'utf8')).toBe('new');
    });

    it('downloads again when the cached file no longer matches its manifest', async () => {
        const manifest = cache('intact');
        writeFileSync(join(dataDir, DATABASE_FILE), 'tampered');

        const prepared = await prepare(fakeR2({ manifest, bytes: encoder.encode('intact') }));

        expect(prepared.source).toBe('download');
        expect(readFileSync(prepared.path, 'utf8')).toBe('intact');
    });

    it('keeps serving the cached copy when R2 is unreachable', async () => {
        const manifest = cache('cached');

        const prepared = await prepare(fakeR2({}, 503));

        expect(prepared).toMatchObject({ manifest, source: 'fallback' });
        expect(log).toHaveBeenCalledWith(expect.stringContaining('manifest unavailable'));
    });

    it('keeps the cached copy when R2 announces a schema this build cannot read', async () => {
        const manifest = cache('cached');
        const next = { ...published('next').manifest, schema_version: 3 };

        const prepared = await prepare(fakeR2({ manifest: next }));

        expect(prepared).toMatchObject({ manifest, source: 'fallback' });
    });

    it('rejects a download that does not match the manifest and keeps the cached copy', async () => {
        const manifest = cache('cached');
        const { manifest: announced } = published('announced');

        const prepared = await prepare(
            fakeR2({ manifest: announced, bytes: encoder.encode('corrupted') })
        );

        expect(prepared).toMatchObject({ manifest, source: 'fallback' });
        expect(readFileSync(prepared.path, 'utf8')).toBe('cached');
        expect(log).toHaveBeenCalledWith(expect.stringContaining('size mismatch'));
    });

    it('rejects a download of the right size with the wrong digest', async () => {
        const { manifest } = published('expected');

        await expect(
            prepare(fakeR2({ manifest, bytes: encoder.encode('EXPECTED') }))
        ).rejects.toThrow(/digest mismatch/);
    });

    it('fails when neither R2 nor the cache can provide a database', async () => {
        await expect(prepare(fakeR2({}, 503))).rejects.toThrow(/no cached copy/);
    });
});
