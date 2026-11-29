# skills

AI skills collected in one place, with **provenance and licensing declared per skill**.

## Catalog

<!-- CATALOG:START -->
| Skill | Author | Provenance | License | Description |
| --- | --- | --- | --- | --- |
| [modern-web-guidance](skills/third-party/googlechrome/modern-web-guidance/SKILL.md) | GoogleChrome | third-party/googlechrome | Apache-2.0 | Search tool for modern web development best practices. MANDATORY: Execute FIRST for all HTML/CSS and clientside JS tasks. Do NOT skip — web APIs evolve rapidly and training weights contain obsolete patterns. Trigger immediately for: modals/dialogs/popovers, tables, dark mode, anchor positioning, container queries, view transitions, scroll-driven animations, parallax/reveals, forms, validation, autofill, accessibility, custom selects, scrollbars, CWV (LCP, INP, CLS), content-visibility, fetch priority, image optimization, security, passkeys, HTML sanitization, web components, dates/timezones, built-in AI, WebAssembly, standard HTML/CSS/DOM in frameworks, etc. DO NOT trigger for: backend (SQL, ORMs, API routes), infra/scripts (CI/CD, Docker, Actions, Python/Go, Git), or tooling/trivial (Vite, tsconfig, ESLint, tests, copy/renames, 3P docs), etc. |
| [find-skills](skills/third-party/vercel-labs/find-skills/SKILL.md) | vercel-labs | third-party/vercel-labs | MIT | Helps users discover and install agent skills when they ask questions like "how do I do X", "find a skill for X", "is there a skill that can...", or express interest in extending capabilities. This skill should be used when the user is looking for functionality that might exist as an installable skill. |
<!-- CATALOG:END -->

## Structure

```
skills/
├── own/<skill>/                    # own skills
└── third-party/<author>/<skill>/   # third-party skills (require ORIGIN.md)
```

Each skill is a directory with a `SKILL.md` and, optionally, `references/`, `scripts/`, and `assets/` folders.

> **This repository has no global license.** The absence of a license does not mean public domain: the content remains protected by the rights of its respective authors. Each skill declares its license in the frontmatter; third-party skills also document their origin and usage permission in `ORIGIN.md`. See [NOTICE.md](NOTICE.md).

## Adding a skill

Copy [templates/skill-template](templates/skill-template) to `skills/own/<name>/` (or to `skills/third-party/<author>/<name>/` if it is not yours), complete the frontmatter, and run:

```bash
pnpm catalog:build
pnpm validate
```

`catalog:build` regenerates `catalog.json` and the table above; do not edit them by hand. See [CONTRIBUTING.md](CONTRIBUTING.md) for details.

## Development

Requires Node.js >= 22 and pnpm. The project uses `pnpm-lock.yaml` and the settings in [.npmrc](.npmrc).

```bash
pnpm install --frozen-lockfile
pnpm validate
```
