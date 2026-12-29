/**
 * Request handler of the production server: the Civ V API, the health check
 * and the Vite build in `dist/`. Client-side routes load the app; any other
 * unknown path loads it too, with a 404 status, so the router shows its
 * not-found page. Responses go out uncompressed: Cloudflare compresses them.
 */
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { isLang, type Lang } from '../src/i18n/languages.ts';

// CONSTANTS
// ##############
/** Client-side routes: keep in step with src/router/index.ts (a test checks it). */
export const CLIENT_ROUTES: readonly string[] = [
    '/civilization-5',
    '/civilization-6',
    '/civilization-7',
    '/mentions-legales',
    '/403',
];

export const CIVILIZATIONS_PATH = '/api/civ5/civilizations';

// When a page loads a new remote origin (data, images, fonts), add it here.
const CONTENT_SECURITY_POLICY = [
    "default-src 'self'",
    "script-src 'self'",
    "connect-src 'self'",
    "img-src 'self' data: https://repository.neuraaak.fr",
    "style-src 'self'",
    "font-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
].join('; ');

export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
    'Content-Security-Policy-Report-Only': CONTENT_SECURITY_POLICY,
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

const CONTENT_TYPES: Readonly<Record<string, string>> = {
    '.css': 'text/css; charset=utf-8',
    '.html': 'text/html; charset=utf-8',
    '.ico': 'image/x-icon',
    '.jpg': 'image/jpeg',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.map': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.txt': 'text/plain; charset=utf-8',
    '.webp': 'image/webp',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
};

// TYPES
// ##############
export interface Civ5Source {
    /** SHA-256 of the database: it versions every API response. */
    version: string;
    civilizations(lang: Lang): unknown[];
}

export interface HandlerOptions {
    distDir: string;
    civ5: Civ5Source;
}

type Handler = (request: IncomingMessage, response: ServerResponse) => Promise<void>;

// FUNCTIONS
// ##############
function sendBody(
    request: IncomingMessage,
    response: ServerResponse,
    status: number,
    contentType: string,
    body: string
): void {
    response.statusCode = status;
    response.setHeader('Content-Type', contentType);
    response.setHeader('Content-Length', Buffer.byteLength(body));
    response.end(request.method === 'HEAD' ? undefined : body);
}

function sendJson(
    request: IncomingMessage,
    response: ServerResponse,
    status: number,
    payload: unknown
): void {
    sendBody(request, response, status, 'application/json; charset=utf-8', JSON.stringify(payload));
}

/** True when `If-None-Match` names `etag`, weak or strong: Cloudflare weakens it. */
function matchesEtag(request: IncomingMessage, etag: string): boolean {
    const header = request.headers['if-none-match'];
    if (!header) return false;
    return header
        .split(',')
        .map(tag => tag.trim().replace(/^W\//, ''))
        .some(tag => tag === etag || tag === '*');
}

/** A regular file's size, or null when the path is missing or a directory. */
async function fileSize(path: string): Promise<number | null> {
    try {
        const info = await stat(path);
        return info.isFile() ? info.size : null;
    } catch {
        return null;
    }
}

/** Streams a regular file; false when it is missing, so the caller can answer 404. */
async function sendFile(
    request: IncomingMessage,
    response: ServerResponse,
    path: string,
    status: number,
    cacheControl?: string
): Promise<boolean> {
    const size = await fileSize(path);
    if (size === null) return false;
    response.statusCode = status;
    response.setHeader(
        'Content-Type',
        CONTENT_TYPES[extname(path).toLowerCase()] ?? 'application/octet-stream'
    );
    response.setHeader('Content-Length', size);
    if (cacheControl) response.setHeader('Cache-Control', cacheControl);
    if (request.method === 'HEAD') {
        response.end();
        return true;
    }
    await new Promise<void>((done, fail) => {
        const stream = createReadStream(path);
        stream.on('error', fail);
        response.on('close', () => {
            stream.destroy();
            done();
        });
        stream.pipe(response);
    });
    return true;
}

/** Vite puts a content hash in the names under /assets/; the HTML is never cached. */
function cacheControlFor(pathname: string, isIndex: boolean): string | undefined {
    if (pathname.startsWith('/assets/')) return 'public, max-age=31536000, immutable';
    return isIndex ? 'no-cache' : undefined;
}

export function createRequestHandler({ distDir, civ5 }: HandlerOptions): Handler {
    const root = resolve(distDir);
    const indexPath = join(root, 'index.html');
    // The database never changes while the process runs: each language is
    // queried and serialized once.
    const bodies = new Map<Lang, string>();

    /**
     * The app shell; the HTML is never cached, so a deployment shows at once.
     * Without a build (`pnpm dev:server` alone), pages answer a plain 404.
     */
    async function sendApp(
        request: IncomingMessage,
        response: ServerResponse,
        status: number
    ): Promise<void> {
        const sent = await sendFile(request, response, indexPath, status, 'no-cache');
        if (!sent) sendBody(request, response, 404, 'text/plain; charset=utf-8', 'Not Found');
    }

    async function serveStatic(
        request: IncomingMessage,
        response: ServerResponse,
        pathname: string
    ): Promise<void> {
        // The router accepts a trailing slash on its routes.
        if (pathname === '/' || CLIENT_ROUTES.includes(pathname.replace(/\/$/, ''))) {
            return sendApp(request, response, 200);
        }
        let decoded: string;
        try {
            decoded = decodeURIComponent(pathname);
        } catch {
            return sendApp(request, response, 404);
        }
        const path = join(root, normalize(decoded));
        // `normalize` resolves `..`, but a path must still land inside `dist/`.
        if (decoded.includes('\0') || !path.startsWith(root + sep)) {
            return sendApp(request, response, 404);
        }
        const cacheControl = cacheControlFor(pathname, path === indexPath);
        const sent = await sendFile(request, response, path, 200, cacheControl);
        if (!sent) await sendApp(request, response, 404);
    }

    function serveCivilizations(
        request: IncomingMessage,
        response: ServerResponse,
        url: URL
    ): void {
        const lang = url.searchParams.get('lang') ?? '';
        if (!isLang(lang)) {
            return sendJson(request, response, 400, { error: 'Unknown or missing language' });
        }
        const etag = `"${civ5.version.slice(0, 16)}-${lang}"`;
        response.setHeader('ETag', etag);
        response.setHeader('Cache-Control', 'no-cache');
        if (matchesEtag(request, etag)) {
            response.statusCode = 304;
            response.end();
            return;
        }
        let body = bodies.get(lang);
        if (body === undefined) {
            body = JSON.stringify(civ5.civilizations(lang));
            bodies.set(lang, body);
        }
        sendBody(request, response, 200, 'application/json; charset=utf-8', body);
    }

    return async function handle(request, response) {
        try {
            for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
                response.setHeader(name, value);
            }
            // `URL` reads a leading `//` (or `/\`) as a host name: keep a single slash.
            const target = (request.url ?? '/').replace(/^[/\\]{2,}/, '/');
            const url = new URL(target, 'http://localhost');
            if (request.method !== 'GET' && request.method !== 'HEAD') {
                response.setHeader('Allow', 'GET, HEAD');
                return sendJson(request, response, 405, { error: 'Method not allowed' });
            }
            if (url.pathname === '/health') {
                return sendBody(request, response, 200, 'text/plain; charset=utf-8', 'OK');
            }
            if (url.pathname === CIVILIZATIONS_PATH) {
                return serveCivilizations(request, response, url);
            }
            if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
                return sendJson(request, response, 404, { error: 'Not found' });
            }
            await serveStatic(request, response, url.pathname);
        } catch (error) {
            console.error('Request failed:', error);
            if (response.headersSent) {
                response.destroy();
            } else {
                sendJson(request, response, 500, { error: 'Internal server error' });
            }
        }
    };
}
