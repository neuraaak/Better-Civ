# TODO

Overview of open work. Scope and acceptance criteria live in each issue.
Last full audit: 2026-12-29.

## Security and supply chain

- [ ] [Validate and enforce the Content Security Policy (#33)](https://github.com/neuraaak/Better-Civ/issues/33).
      Stop inlining fonts as `data:` URLs first: the current policy blocks them.
      Then replace `Content-Security-Policy-Report-Only` with `Content-Security-Policy`.
- [ ] [Harden the branch protection of main (#54)](https://github.com/neuraaak/Better-Civ/issues/54).
      Disable force pushes; back the code-owner rule with a file or drop it.
- [ ] [Enable Dependabot alerts, security updates and code scanning (#55)](https://github.com/neuraaak/Better-Civ/issues/55).
      All three are off in the repository settings.
- [ ] [Dependabot queue: group the updates (#39)](https://github.com/neuraaak/Better-Civ/issues/39).
      Critical advisories are fixed; `groups` and a higher PR limit remain.

## Compliance and governance

- [ ] [Ship the third-party licence notices and credit the sources (#60)](https://github.com/neuraaak/Better-Civ/issues/60).
      OFL fonts, MIT libraries and Phosphor icons; check the civvapi licence.
- [ ] [Add a LICENSE file (#42)](https://github.com/neuraaak/Better-Civ/issues/42).
      MIT is declared in `package.json` and the README, but no license file exists.
- [ ] [Add a legal notice and a short privacy statement (#61)](https://github.com/neuraaak/Better-Civ/issues/61).
      Confirm the obligations on Legifrance first.
- [ ] [Add the missing community files (#69)](https://github.com/neuraaak/Better-Civ/issues/69).
      Pull request and issue templates, code of conduct.

## Accessibility and user experience

- [ ] [Make the detail panel a modal dialog (#56)](https://github.com/neuraaak/Better-Civ/issues/56).
      Keyboard focus escapes behind the overlay.
- [ ] [Remember the chosen language and detect the browser language (#59)](https://github.com/neuraaak/Better-Civ/issues/59).
      The site always starts in French, even after a choice.
- [ ] [Replace role=button on the civilization cards (#57)](https://github.com/neuraaak/Better-Civ/issues/57).
      Headings, tier and categories are hidden from screen readers.
- [ ] [Fix the remaining WCAG AA defects (#58)](https://github.com/neuraaak/Better-Civ/issues/58).
      Target size, contrast, progress bar name, tabs.
- [ ] [Add the page metadata (#65)](https://github.com/neuraaak/Better-Civ/issues/65).
      Description, social preview, `robots.txt`, distinct titles.

## Release, tests and performance

- [ ] [Bump the released version and publish release notes (#62)](https://github.com/neuraaak/Better-Civ/issues/62).
      Production runs nine commits past the v2.6.0 tag shown in the footer.
- [ ] [Add a browser smoke test of the production server to CI (#63)](https://github.com/neuraaak/Better-Civ/issues/63).
      Real server and build, CSP violations and axe-core included.
- [ ] [Send a cache policy for the static files outside /assets/ (#64)](https://github.com/neuraaak/Better-Civ/issues/64).
      No `Cache-Control` nor validator today.

## Standards and maintainability

- [ ] [Tooling coherence (#40)](https://github.com/neuraaak/Better-Civ/issues/40).
      typescript-eslint skew, unused Prettier plugins, `.scripts/` outside CI,
      no security lint.
- [ ] [Make the Civ V queries deterministic and share the schema version (#68)](https://github.com/neuraaak/Better-Civ/issues/68).
      `LIMIT 1` without `ORDER BY`; version `2` written in two places.
- [ ] [Split the oversized components and clear the SonarCloud findings (#66)](https://github.com/neuraaak/Better-Civ/issues/66).
      Seven files over 500 lines, 22 open findings.
- [ ] [Remove dead code and orphan configuration (#67)](https://github.com/neuraaak/Better-Civ/issues/67).
      Unused importer code, translation keys, CSS, icons and config files.
