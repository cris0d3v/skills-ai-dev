# Templates

- `skill-template/`: starting point for an own skill. Copy it to `skills/own/<name>/` and fill in the frontmatter.
- `ORIGIN.md.example`: copy it to `skills/third-party/<author>/<name>/ORIGIN.md` when the skill is not yours.

The frontmatter `name` must match the folder name and be in kebab-case.
After copying, run `pnpm catalog:build` and `pnpm validate`.
