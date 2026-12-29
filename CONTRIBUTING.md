# Contributing to Better-Civ

All contributors must open a **pull request** targeting `main`, including for
documentation changes. Only the repository owner may commit or push directly
to `main`.

## Start a change

1. Check existing issues and pull requests for related work. For a large
   change, such as a new game, view or data source, discuss the proposed
   behavior in an issue before implementing it.
2. Fork the repository if you need write access. In your clone, create a
   branch from the latest `main` and keep it focused on one change.
3. Install Node.js 26 (the version in `.nvmrc`) and pnpm 12.31 or later, then
   run these commands from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm check
```

`pnpm check` runs the Prettier check, ESLint, `vue-tsc`, the tests and a
production build. `pnpm install` also sets up the Husky pre-commit hook, which
formats and lints the staged files. Fix the cause when a hook fails: do not
bypass it with `--no-verify`.

## Verify your change

Add a regression test for a bug fix and keep the coverage thresholds of
`config/vitest.config.js`. Run `pnpm test:coverage` to check them.

- **User interface**: check the change with `pnpm dev`.
- **Routes**: add every new client-side route to `CLIENT_ROUTES` in
  `server/http.ts`, or a direct load answers with a 404 status. A test checks
  that both lists match.
- **Server**: `server/` runs on Node.js 26 without a build step, so use only
  TypeScript syntax that Node can strip (no `enum`, no parameter properties)
  and import local files with their `.ts` extension. Run `pnpm dev:server`
  next to `pnpm dev` to work on the API.
- **Text**: declare every new string in `src/i18n/messages.ts`, then add it to
  each language file of `src/i18n/locales/`: the type check fails when one is
  missing.
- **Data pipeline**: when you change `.scripts/`, run `pnpm type-check:scripts`.
  `pnpm db:build:civ5` downloads the public civvapi data and writes generated
  files that Git ignores: never commit them.
- **Security headers**: when you add a remote origin (data, images, fonts),
  update the Content Security Policy in `server/http.ts` in the same pull request.

## Open a pull request

Use English and [Conventional Commits](https://www.conventionalcommits.org/)
for commit messages. Push your branch and open a pull request against `main`.
The pull request template asks for the following, so that reviewers can
reproduce your results.

- The problem, the proposed change and any related issue.
- Steps to verify the behavior, including the expected result, and a
  screenshot for a visual change.
- Checks you ran, their results and any checks you skipped with the reason.

Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

Follow [SECURITY.md](SECURITY.md) for private vulnerability reports. Remove
credentials and personal data from logs and screenshots before sharing them.
