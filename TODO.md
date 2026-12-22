# TODO

Overview of open work. Scope and acceptance criteria live in each issue.

## Security and supply chain

- [ ] [Validate and enforce the Content Security Policy (#33)](https://github.com/neuraaak/Better-Civ/issues/33).
      Review item 01-QUAL-008: check CSP reports on a deployment, resolve violations,
      then replace `Content-Security-Policy-Report-Only` with `Content-Security-Policy`.
      No reporting endpoint exists yet, and `frame-ancestors` is not enforced: add
      `X-Frame-Options: DENY` meanwhile.
- [ ] [Dependabot queue blocked at 5 PRs; critical dev advisories (#39)](https://github.com/neuraaak/Better-Civ/issues/39).
      Merge the pending PRs, group updates, upgrade vitest 3 → 5 and eslint.

## Fixes

- [ ] [Direct load of an unknown path bypasses NotFoundView (#41)](https://github.com/neuraaak/Better-Civ/issues/41).
      Vercel rewrites list four paths only; confirm on the deployment first.

## Standards

- [ ] [Tooling coherence: version skews, unused Prettier plugins, .scripts/ outside CI (#40)](https://github.com/neuraaak/Better-Civ/issues/40).
      Vitest packages, typescript-eslint, `@eslint/js` and `@types/node` out of step;
      lint and type-check `.scripts/` in CI; drop `corepack enable` from the README.

## Governance

- [ ] [Add a LICENSE file (#42)](https://github.com/neuraaak/Better-Civ/issues/42).
      MIT is declared in `package.json` and the README, but no license file exists.
