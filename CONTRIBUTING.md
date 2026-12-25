# Contributing to Tact UI

Thanks for contributing to **tact-ui**. Follow this workflow so every change stays fast, accessible, and consistent with the design system.

## Branching & Pull Requests

- Never push directly to `main`.
- Branch off `main` using a descriptive prefix:
  - `feature/<name>` — new components or capabilities
  - `fix/<name>` — bug fixes
  - `refactor/<name>` — internal cleanup without behavior changes
  - `docs/<name>` / `chore/<name>` — documentation, tooling, or maintenance
- Use [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`).
- Open a Pull Request targeting `main`. All PRs require green CI checks and review approval from `@davidaganov` (see `.github/CODEOWNERS`).

## Automated Checks (Local vs CI)

Git hooks in `.githooks/` are installed automatically on `pnpm install` (`core.hooksPath = .githooks`).

| Stage             | What runs                                                                                                                                                                                           | Goal                                                                  |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `pre-commit`      | ESLint `--fix` and Prettier `--write` on **staged files only** (a file staged in part is left alone), plus `pnpm test:ui` and `pnpm test:a11y` when `src/` or `__tests__/` changed                  | Fast (~2–5s) formatting, lint, design-system, and accessibility guard |
| `pre-push`        | Blocks direct pushes to `main`, runs `pnpm type-check` and `pnpm test`                                                                                                                              | Catch type errors and unit test regressions before opening a PR       |
| GitHub Actions CI | `type-check`, `lint`, `format:check`, `test`, `build`, `build:playground`, `llms.txt` / `tokens.json` freshness check, `publint`, `size-limit`, and Playwright browser tests (`pnpm test:geometry`) | Full end-to-end verification in a clean environment                   |

## Updating Public Component APIs or Tokens

If you change component props, events, slots, `ui` parts, or theme presets, regenerate the AI reference files before committing:

```sh
pnpm build:ai
```

CI verifies that `llms.txt`, `llms-full.txt`, and `tokens.json` are up to date.
