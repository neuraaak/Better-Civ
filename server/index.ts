/**
 * Production entry point. Prepares the Civ V database (persistent volume in
 * production, `.data/` locally), then serves the API and the Vite build.
 *
 * Environment: PORT (default 3000), DATA_DIR (default `.data`),
 * DIST_DIR (default `dist`), ARTIFACT_BASE (default: the R2 folder).
 */
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createCiv5Repository } from './civ5.ts';
import { prepareDatabase } from './database.ts';
import { createRequestHandler } from './http.ts';

// CONSTANTS
// ##############
const DEFAULT_ARTIFACT_BASE = 'https://repository.neuraaak.fr/better-civ/civilization-5';
/** Grace period for open requests on SIGTERM, below Docker's 10 s stop timeout. */
const SHUTDOWN_TIMEOUT_MS = 5_000;

// MAIN
// ##############
const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 0 || port > 65_535) {
    throw new Error(`Invalid PORT: ${process.env.PORT}`);
}
const artifactBase = process.env.ARTIFACT_BASE ?? DEFAULT_ARTIFACT_BASE;

const prepared = await prepareDatabase({
    dataDir: resolve(process.env.DATA_DIR ?? '.data'),
    artifactBase,
});
const database = new DatabaseSync(prepared.path, { readOnly: true });
const repository = createCiv5Repository(database, artifactBase);

const server = createServer(
    createRequestHandler({
        distDir: resolve(process.env.DIST_DIR ?? 'dist'),
        civ5: { version: prepared.manifest.sha256, civilizations: repository.civilizations },
    })
);
server.listen(port, () => console.log(`Better-Civ listening on port ${port}`));

function shutdown(signal: string): void {
    console.log(`${signal} received, closing`);
    server.close(() => {
        database.close();
        process.exit(0);
    });
    setTimeout(() => process.exit(0), SHUTDOWN_TIMEOUT_MS).unref();
}
process.once('SIGTERM', () => shutdown('SIGTERM'));
process.once('SIGINT', () => shutdown('SIGINT'));
