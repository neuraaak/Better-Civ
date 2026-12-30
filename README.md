# Better-Civ

Better-Civ is a Vue 3 application for exploring and comparing the civilizations of Civilization V.

## Installation

```bash
git clone https://github.com/neuraaak/Better-Civ.git
cd Better-Civ
npm install --global pnpm@12.31.0
pnpm install --frozen-lockfile
```

## Development

Run the API server and the Vite development server in two terminals:

```bash
pnpm dev:server
pnpm dev
```

The app is available at `http://localhost:5173`. Vite forwards `/api` to the API server on port 3000, which downloads the Civ V database from R2 into `.data/` on its first start (Node.js 26 runs its TypeScript directly).

To try the production server locally, run `pnpm build`, then `pnpm start` and open `http://localhost:3000`.

## Build

```bash
pnpm build
```

This creates the production bundle in `dist/`.

## Testing

```bash
pnpm test:run
pnpm test:coverage
```

Use `pnpm test` for watch mode and `pnpm test:ui` to open the Vitest interface.

## Quality and Maintenance

```bash
pnpm lint
pnpm lint:fix
pnpm type-check
pnpm format
pnpm format:check
pnpm validate:quick
pnpm check
```

- `pnpm lint` checks JavaScript, TypeScript, Vue, test, and configuration files.
- `pnpm lint:fix` applies automatic lint fixes where possible.
- `pnpm type-check` runs `vue-tsc` on the sources and the tests, and `tsc` on the server, without emitting files.
- `pnpm format` rewrites supported files with Prettier; use `pnpm format:check` in CI or before committing.
- `pnpm validate:quick` runs linting and type checking.
- `pnpm check` runs formatting checks, linting, type checking, tests, and a production build.

`pnpm install` enables the Husky Git hooks (`prepare` script). The pre-commit hook runs lint-staged, which formats staged files with Prettier and fixes them with ESLint.

For dependency and workspace upkeep:

```bash
pnpm deps:check
pnpm deps:audit
pnpm clean
```

`pnpm deps:check` lists available dependency updates, `pnpm deps:audit` checks known vulnerabilities, and `pnpm clean` removes generated build files. The `deps:update*` scripts update dependency ranges and should be reviewed before use.

To rebuild the Civ V database from scratch from the public civvapi source, for instance if the published copy were lost (this is a recovery tool, not a routine step):

```bash
pnpm db:build:civ5
```

The command writes `bin/assets/db/civilization-5.sqlite` and its integrity
metadata to `bin/assets/db/civilization-5.manifest.json`. Both files are
generated artifacts and are ignored by Git.

For the upcoming Civilization VI data integration, the planned source is
[mrobaczyk/civ6](https://github.com/mrobaczyk/civ6).

## Deployment

The app runs on a self-hosted [Coolify](https://coolify.io) instance, which deploys every push to `main`. Coolify builds it with [Railpack](https://railpack.com), without a Dockerfile: Railpack runs `pnpm build`, then starts the Node.js server of `server/` (`railpack.json`).

The server has no dependency beyond Node.js. It answers:

- `/api/civ5/civilizations?lang=<code>`: the civilization list of a language, read from the SQLite database with `node:sqlite`. Each language is queried once per process; the response carries an `ETag` built from the database digest.
- `/health`: 200 for the container health check.
- Everything else from `dist/`: the client-side routes load the app, and an unknown path loads it with a 404 status, so the router shows its not-found page. The files under `/assets/` are cached for a year.

`server/http.ts` holds the HTTP headers, including the Content Security Policy, and the list of client-side routes. Responses go out uncompressed: Cloudflare compresses them.

### Civ V database

The database is published on Cloudflare R2, at `repository.neuraaak.fr/better-civ/civilization-5/`, with its manifest (size and SHA-256). At start-up the server compares that manifest with its cached copy in `DATA_DIR`:

- unchanged: the cached copy is reused, nothing is downloaded;
- changed: the new database is downloaded, checked against the manifest, then swapped in;
- R2 unreachable, or a database announcing a schema this build cannot read: the cached copy keeps the site up.

To publish a new database, upload it and its manifest to R2, then redeploy or restart the app. The browser never reads the database, so R2 needs no CORS rule for it; the images are loaded with `<img>` and need none either.

### Coolify settings

| Setting                       | Value                                                      |
| ----------------------------- | ---------------------------------------------------------- |
| Build pack                    | Railpack                                                   |
| Port exposed and health check | `80`, path `/health`                                       |
| Environment variables         | `PORT=80`, `DATA_DIR=/data` (also for preview deployments) |
| Persistent storage            | volume mounted on `/data`                                  |
| Watch paths                   | see below                                                  |

The watch paths list what the build never reads, so that a change limited to these files deploys neither `main` nor a preview:

```text
!.github/**
!.husky/**
!.scripts/**
!tests/**
!**/*.md
!LICENSE
!.markdownlint.yaml
!.prettierrc.json
!.prettierignore
!.sonarcloud.properties
!cliff.toml
!herald.config.json
!config/eslint.config.js
!config/vitest.config.js
```

Each preview deployment gets its own volume, empty at first: it downloads the database once.

## Data and image sources

Better-Civ is a non-commercial fan project, not affiliated with Firaxis or 2K. The names, texts and images of Civilization belong to them.

- **[civvapi](https://github.com/Eyefyre/civvapi)** (Eyefyre): the data and the icons of Civilization V. The repository publishes no licence (checked on 2026-12-29, at commit `09997cb`), so nothing grants a right to reuse its own work. Its data and icons are extracted from the game.
- **[Civilization Wiki](https://civilization.fandom.com/wiki/Civilization_V)**: the two icons listed in [`.scripts/db/civ5/assets/README.md`](.scripts/db/civ5/assets/README.md).
- **2K** [does not generally object](https://support.2k.com/hc/articles/201335153) to non-commercial fan use of its material, and may ask for its removal.

`pnpm build` writes `dist/THIRD-PARTY-NOTICES.txt`, with the licence of every library, font and icon set that the site redistributes (`config/thirdPartyNotices.js`). The build fails when one of them ships no licence file.

## License

The code is released under the [MIT License](LICENSE), which does not cover the game data and images above.
