/**
 * Keeps a verified copy of the published Civ V database in the data directory,
 * a persistent volume in production. At start-up the manifest on R2 decides: an
 * unchanged database is reused, a new one is downloaded, checked against the
 * manifest and swapped in. When R2 cannot be reached, or publishes a database
 * this build cannot read, the cached copy keeps the site up.
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// CONSTANTS
// ##############
/**
 * Schema the queries of `civ5.ts` expect; the manifest must announce it. The importer
 * in `.scripts/db/civ5/` publishes the same constant.
 */
export const SCHEMA_VERSION = 2;
export const DATABASE_FILE = 'civilization-5.sqlite';
export const MANIFEST_FILE = 'civilization-5.manifest.json';
const DEFAULT_TIMEOUT_MS = 60_000;

// TYPES
// ##############
export interface DatabaseManifest {
    schema_version: number;
    size_bytes: number;
    sha256: string;
}

export type FetchLike = (url: string, init: { signal: AbortSignal }) => Promise<Response>;

export interface PrepareOptions {
    /** Directory that holds the cached database and its manifest. */
    dataDir: string;
    /** R2 folder that publishes `civilization-5.sqlite` and its manifest. */
    artifactBase: string;
    fetch?: FetchLike;
    log?: (message: string) => void;
    timeoutMs?: number;
}

export interface PreparedDatabase {
    path: string;
    manifest: DatabaseManifest;
    /** `cache`: unchanged on R2; `download`: fetched now; `fallback`: R2 unusable. */
    source: 'cache' | 'download' | 'fallback';
}

// FUNCTIONS
// ##############
export function parseManifest(payload: unknown): DatabaseManifest {
    const candidate = payload as Record<string, unknown> | null;
    if (
        typeof candidate?.sha256 !== 'string' ||
        !/^[a-f0-9]{64}$/.test(candidate.sha256) ||
        !Number.isInteger(candidate.size_bytes) ||
        candidate.schema_version !== SCHEMA_VERSION
    ) {
        throw new TypeError(`Unusable manifest: expected schema version ${SCHEMA_VERSION}`);
    }
    return {
        schema_version: SCHEMA_VERSION,
        size_bytes: candidate.size_bytes as number,
        sha256: candidate.sha256,
    };
}

export function sha256Hex(bytes: Uint8Array): string {
    return createHash('sha256').update(bytes).digest('hex');
}

function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

function assertMatches(bytes: Uint8Array, manifest: DatabaseManifest): void {
    if (bytes.byteLength !== manifest.size_bytes) {
        throw new Error(`Database size mismatch: ${bytes.byteLength} vs ${manifest.size_bytes}`);
    }
    const digest = sha256Hex(bytes);
    if (digest !== manifest.sha256) {
        throw new Error(`Database digest mismatch: ${digest} vs ${manifest.sha256}`);
    }
}

/** The cached manifest, if the cached database still matches it byte for byte. */
async function readCachedManifest(dataDir: string): Promise<DatabaseManifest | null> {
    try {
        const manifest = parseManifest(
            JSON.parse(await readFile(join(dataDir, MANIFEST_FILE), 'utf8'))
        );
        assertMatches(await readFile(join(dataDir, DATABASE_FILE)), manifest);
        return manifest;
    } catch {
        return null;
    }
}

/** Writes beside the target, then renames: a crash never leaves a half-written file. */
async function writeAtomically(path: string, data: Uint8Array | string): Promise<void> {
    const temporary = `${path}.tmp`;
    await writeFile(temporary, data);
    await rename(temporary, path);
}

async function download(fetch: FetchLike, url: string, timeoutMs: number): Promise<Response> {
    const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (!response.ok) throw new Error(`GET ${url} answered HTTP ${response.status}`);
    return response;
}

/**
 * Makes sure `dataDir` holds the database R2 publishes, and returns its path.
 * Throws only when neither R2 nor the cache can provide a usable database.
 */
export async function prepareDatabase(options: PrepareOptions): Promise<PreparedDatabase> {
    const {
        dataDir,
        artifactBase,
        fetch = globalThis.fetch,
        log = console.log,
        timeoutMs = DEFAULT_TIMEOUT_MS,
    } = options;
    await mkdir(dataDir, { recursive: true });
    const path = join(dataDir, DATABASE_FILE);
    const cached = await readCachedManifest(dataDir);

    const fallBack = (reason: string): PreparedDatabase => {
        if (!cached) throw new Error(`No usable database: ${reason}, and no cached copy`);
        log(`Using the cached database ${cached.sha256.slice(0, 12)}: ${reason}`);
        return { path, manifest: cached, source: 'fallback' };
    };

    let remote: DatabaseManifest;
    try {
        const response = await download(fetch, `${artifactBase}/${MANIFEST_FILE}`, timeoutMs);
        remote = parseManifest(await response.json());
    } catch (error) {
        return fallBack(`manifest unavailable (${messageOf(error)})`);
    }

    if (cached?.sha256 === remote.sha256) {
        log(`Database ${remote.sha256.slice(0, 12)} unchanged on R2, reusing the cached copy`);
        return { path, manifest: cached, source: 'cache' };
    }

    let bytes: Uint8Array;
    try {
        const response = await download(fetch, `${artifactBase}/${DATABASE_FILE}`, timeoutMs);
        bytes = new Uint8Array(await response.arrayBuffer());
        assertMatches(bytes, remote);
    } catch (error) {
        return fallBack(`download failed (${messageOf(error)})`);
    }
    // Database first: a crash before the manifest is written leaves a mismatched
    // pair, which the next start treats as no cache at all. A write error is not
    // caught: the cached copy may already be overwritten.
    await writeAtomically(path, bytes);
    await writeAtomically(join(dataDir, MANIFEST_FILE), JSON.stringify(remote, null, 2));
    log(`Downloaded database ${remote.sha256.slice(0, 12)} (${remote.size_bytes} bytes)`);
    return { path, manifest: remote, source: 'download' };
}
