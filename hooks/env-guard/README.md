# env-guard

Blocks tool calls that would read, edit, search, or print environment files, or dump system environment variables, before the tool runs.

## What is blocked

- Files whose name is `.env` or `.env.<suffix>`, at any depth: `.env`, `.env.local`, `.env.production`, `config/.env.test`, `**/.env*`.
- Shell commands that expose environment values: `printenv`, a standalone `env`, `export -p`, `declare -p`, `process.env`, `os.environ`, PowerShell `Env:` drives, and `/proc/<pid>/environ`.
- Read, edit, glob, grep, shell, and `execute.before` tool inputs, plus OpenCode permission checks for `read`, `edit`, `glob`, `grep`, and `shell`.

## Allowed templates

`.env.example`, `.env.template`, and `.env.sample` are allowed, including glob patterns such as `**/.env.example`. Variants such as `.env.example.local` remain blocked.

## Claude Code

Project files created here:

- `hooks/env-guard/detect.mjs` — shared detection logic.
- `.claude/hooks/block-env-access.mjs` — `PreToolUse` command hook.
- `.claude/settings.json` — registers the hook for every tool call.

Registration in `.claude/settings.json`:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "*",
        "hooks": [
          {
            "type": "command",
            "command": "node",
            "args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/block-env-access.mjs"],
            "timeout": 10
          }
        ]
      }
    ]
  }
}
```

For all projects, copy the hook to `~/.claude/hooks/block-env-access.mjs`, copy `detect.mjs` to `~/.claude/hooks/env-guard/detect.mjs`, adjust the relative import, and register it in `~/.claude/settings.json` using the absolute path to the hook instead of `${CLAUDE_PROJECT_DIR}`.

On a block, the hook writes a clear reason to stderr, prints `permissionDecision: "deny"` as JSON, and exits with code `2`, so Claude Code stops the call before the tool runs. Allowed calls exit `0` without output.

## OpenCode (V2)

Project files created here:

- `.opencode/plugins/env-guard/index.js` — V2 plugin using `permission.hook("evaluate")` and `tool.hook("execute.before")`.
- `opencode.json` — registers the local plugin directory.

Registration in `opencode.json`:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["./.opencode/plugins/env-guard"]
}
```

Plugins inside `.opencode/plugins/` are also auto-loaded, so the explicit `plugins` entry is optional. For all projects, place the plugin under `~/.config/opencode/plugins/env-guard/index.js`, keep `detect.mjs` at a reachable relative path, and add `~/.config/opencode/plugins/env-guard` to the `plugins` array in `~/.config/opencode/opencode.json`.

The permission hook sets `effect: "deny"` with the reason before the action runs; the tool hook is a second check on raw tool input. Config changes reload automatically; use `/reload` to force a reload.

## Test

Run the detector cases:

```sh
node hooks/env-guard/selftest.mjs
```

Test the Claude Code hook end to end (PowerShell):

```powershell
'{"tool_name":"Read","tool_input":{"file_path":"/repo/.env' + '"}}' | node .\.claude\hooks\block-env-access.mjs; "exit=$LASTEXITCODE"
```

Expected: a `BLOCKED by env-guard` message, the deny JSON, and `exit=2`. Replacing the last segment with `.env.example` gives `exit=0` and no output.
