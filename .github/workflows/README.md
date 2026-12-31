# CI/CD Pipeline

Numbered reusable workflows, one responsibility each, numbered by dependency
order. The number sorts them in the file tree and documents the cascade. The
chain follows the shared `00`–`04` architecture; this repo uses the first three,
plus the weekly audit, which stays outside the chain.

```text
00-install-deps  ← primes the pnpm store cache (keyed on pnpm-lock.yaml)
01-ci            ← format, lint, type-check, audit, tests + coverage gate, build
02-tag-sync      ← orchestrator: CI gate → immutable vX.Y.Z tag + GitHub release
07-weekly-audit  ← Monday security scan of main, even without changes
```

There is no `03-publish` (the app is private, nothing goes to a registry) and
no `04-docs` (no docs site). Coolify deploys `main` through its GitHub App,
outside this cascade.

Only `02-tag-sync` (push to `main`), `01-ci` (pull requests), `07-weekly-audit`
(Monday, 05:17 UTC) and manual dispatches start a run. `00-install-deps` is
`workflow_call` only.

## Toolchain

- **pnpm**: version read from `packageManager` in `package.json` by
  `pnpm/action-setup` (no `version:` input — passing both fails the action).
- **Node**: version read from `.nvmrc` by `actions/setup-node`, except in the
  test matrix. `quality` fails when `.nvmrc`, `.node-version` and `engines.node`
  do not match.
- **Install**: always `pnpm install --frozen-lockfile`. The store cache is keyed
  on `pnpm-lock.yaml`.

## `01-ci` jobs

| Job                | Command                                         | Gates |
| ------------------ | ----------------------------------------------- | ----- |
| `quality`          | Node.js pins, `pnpm format:check`, `pnpm lint`  | yes   |
| `type-check`       | `pnpm type-check` (`vue-tsc`, src + tests)      | yes   |
| `security`         | `pnpm audit --audit-level high --prod`          | yes   |
| `test`             | `pnpm test:coverage` (thresholds in vitest cfg) | yes   |
| `test-informative` | `pnpm test:coverage` on the next Node.js major  | no    |
| `build`            | `pnpm build` (Vite → `dist/` artifact)          | yes   |
| `result`           | every job above marked `yes`, as `CI result`    | yes   |

Together they are `pnpm check` plus the dependency audit and the coverage gate.
`security` reads an external advisory feed, so the other jobs never wait for it.

**CI result** is the only status check to require in the branch protection of
`main`. It fails if a blocking job fails, is cancelled or is skipped. `Security
scan` is part of it: a high or critical advisory on a runtime dependency blocks
every pull request and release until it is fixed.

## Test matrix

| Node.js    | Ubuntu      | Windows  |
| ---------- | ----------- | -------- |
| 24 (LTS)   | blocking    | blocking |
| 26 (LTS)   | blocking    | blocking |
| 27 (alpha) | informative | —        |

- Both groups start once `quality` and `type-check` pass.
- `build` starts once every blocking test passes, and is skipped otherwise.
- `build` and `CI result` do not wait for the informative job, which is
  skipped on `main`.
- No macOS: GitHub has few of these runners, and jobs can queue for long.
- Production runs Node 26 only. `engines.node` stays on `26.x` because Railpack
  reads it to choose the production version, so the matrix installs with
  `--config.engine-strict=false`.
- The branch protection of `main` requires `CI result`, not the matrix jobs: the
  matrix can change without touching the protection.

## Release modes

`02-tag-sync` does **not** bump the version — a human writes it in
`package.json`. One `tag_action` drives the release:

| Context                            | `tag_action` | Tag                 |
| ---------------------------------- | ------------ | ------------------- |
| push to `main`, version is new     | `create`     | `vX.Y.Z` + release  |
| push to `main`, tag already exists | `skip`       | none                |
| `workflow_dispatch` off `main`     | `preview`    | none                |
| pull request                       | —            | none (`01-ci` only) |

- **Release notes**: git-cliff writes them from the commits since the previous
  tag, with the groups of `cliff.toml`.
- **Forgotten bump**: in `skip` mode, the run shows a warning that lists the
  `feat` and `fix` commits made since the last tag. It never fails, because
  Coolify has already deployed them.

## Tag immutability

- **`vX.Y.Z`** — created once, **never force-pushed**. Bump the version to
  release again.
- No floating alias (`vX-latest`): nothing consumes this app by tag, so only
  the release tag exists.

## CI gates everything

`tag-sync` runs `needs: ci`, where `ci: uses: ./01-ci.yml`. A failing format,
lint, type-check, audit, test or build step blocks the tag.

A workflow alone does not block a merge: make `CI result` a required status
check in the branch protection of `main`.

## Local equivalents

```bash
# 01-ci
pnpm check                              # format, lint, type-check, tests, build
pnpm test:coverage                      # coverage thresholds
pnpm audit --audit-level high --prod
```
