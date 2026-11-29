# Contributing

## Adding a skill

1. Copy `templates/skill-template/` to the destination matching its provenance:
   - Own: `skills/own/<skill-name>/`
   - Third-party: `skills/third-party/<author>/<skill-name>/` (the author must also be kebab-case).
2. Fill in the `SKILL.md` frontmatter:

   | Field | Required | Notes |
   | --- | --- | --- |
   | `name` | yes | Kebab-case and equal to the folder name. |
   | `description` | yes | What it does and when to use it. |
   | `owner` | yes | `own` or `third-party/<author>`. Must match the path. |
   | `license` | yes | SPDX identifier (e.g. `MIT`) or `proprietary`. |
   | `author` | third-party only | Name or handle of the original creator. |
   | `source` | third-party only | http(s) URL of the original source. |
   | `tags` | no | List of tags. |

3. For third-party skills, copy `templates/ORIGIN.md.example` into the skill folder and complete it with the author, URL, upstream license, usage permission, and modifications.
4. If the declared license is not `proprietary`, include that skill's `LICENSE` file in its folder.
5. Add the third-party skill to the table in [NOTICE.md](NOTICE.md).
6. Regenerate and validate:

   ```bash
   pnpm catalog:build
   pnpm validate
   ```

## What not to do

- Do not edit `catalog.json` or the README table by hand; they are generated automatically.
- Do not add third-party skills without `ORIGIN.md` and a documented usage permission.
- Do not add a global license to the repository: it cannot cover third-party content.

## Commits

Use Conventional Commits, one logical change per commit. Examples:

```
feat: add pdf-extractor skill
docs: document third-party attribution
ci: validate catalog on pull requests
```

No automatic push; each commit is reviewed before it is shared.
