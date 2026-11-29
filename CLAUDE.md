# Claude Code instructions

This repository contains AI skills in `skills/`, split by provenance:

- `skills/own/`: own skills.
- `skills/third-party/<author>/`: third-party skills; each requires `ORIGIN.md`.

Before starting, read `README.md` and `catalog.json`.

## Conventions

- Create every skill from `templates/skill-template/`.
- The frontmatter `name` must be kebab-case and match the folder name.
- Required frontmatter fields are `name`, `description`, `owner`, and `license`. Third-party skills also require `author` and `source`.
- `catalog.json` and the README table are generated automatically: **do not edit them by hand**.

## After any change in `skills/`

```bash
pnpm catalog:build
pnpm validate
```

See `CONTRIBUTING.md` for the contribution flow and `NOTICE.md` for attribution rules.

> Keep this file and `AGENTS.md` in sync.
