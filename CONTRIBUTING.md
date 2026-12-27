# Contributing to TactUI

Thanks for contributing to **tact-ui**. Follow this workflow so every change stays fast, accessible, and consistent with the design system.

## Branching & Pull Requests

- Never push directly to `main`.
- Branch off `main` using a descriptive prefix:
  - `feature/<name>` — new components or capabilities
  - `fix/<name>` — bug fixes
  - `refactor/<name>` — internal cleanup without behavior changes
  - `docs/<name>` / `chore/<name>` — documentation, tooling, or maintenance
- Use [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`).
- Open a Pull Request targeting `main`. All PRs require green CI checks.

## Automated Checks (Local vs CI)

Git hooks in `.githooks/` are installed automatically on `pnpm install` (`core.hooksPath = .githooks`).

| Stage             | What runs                                                                                                                                                                                          | Goal                                                                          |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `pre-commit`      | ESLint `--fix` and Prettier `--write` on **staged files only** (a file staged in part is left alone), plus `pnpm test:ui` and `pnpm test:a11y` when `src/` or `__tests__/` changed                 | Fast (~2–5s) formatting, lint, design-system, and accessibility guard         |
| `pre-push`        | Blocks direct pushes to `main`, runs `pnpm check:ci` (`scripts/verify-ci.mjs`: types, lint, format, unit tests, build, generated docs freshness, playground build, `check:pkg`, `check:size`, e2e) | Catch every CI issue locally before pushing or opening a PR                   |
| GitHub Actions CI | Same full verification suite in a clean Linux environment                                                                                                                                          | Final gate on PRs to `main` (and before `release-please` publishes a release) |

## Releasing

`release-please` manages releases directly from `main` — no `dev` branch is needed:

1. Merge feature and fix PRs into `main` using Conventional Commits (`feat:`, `fix:`, `feat!:`). Nothing is published to npm yet.
2. `release-please` maintains a single open release PR (`chore(main): release X.Y.Z`) and updates its version and `CHANGELOG.md` automatically.
3. Whenever you want to publish, merge that release PR. `.github/workflows/release.yml` creates the tag, verifies it matches `package.json`, builds, runs `check:pkg`, and publishes to npm.

## Updating Public Component APIs or Tokens

If you change component props, events, slots, `ui` parts, or theme presets, regenerate the AI reference files before committing:

```sh
pnpm build:ai
```

CI verifies that `llms.txt`, `llms-full.txt`, and `tokens.json` are up to date.
