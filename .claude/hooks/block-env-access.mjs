import { inspectToolCall } from '../../hooks/env-guard/detect.mjs';

let raw = '';
for await (const chunk of process.stdin) raw += chunk;

let payload;
try {
  payload = JSON.parse(raw);
} catch {
  const reason = 'BLOCKED by env-guard: could not parse the hook input; refusing to run the tool.';
  console.error(reason);
  process.stdout.write(
    `${JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: reason,
      },
    })}\n`,
  );
  process.exit(2);
}

const verdict = inspectToolCall({
  toolName: payload.tool_name,
  toolInput: payload.tool_input,
});

if (verdict) {
  console.error(verdict.reason);
  process.stdout.write(
    `${JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: verdict.reason,
      },
    })}\n`,
  );
  process.exit(2);
}

process.exit(0);
