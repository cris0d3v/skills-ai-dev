import { inspectPermission, inspectToolCall } from './detect.mjs';

const cases = [
  ['read .env', () => inspectToolCall({ toolName: 'Read', toolInput: { file_path: '/repo/.env' } }), true],
  [
    'read .env.production',
    () => inspectToolCall({ toolName: 'Read', toolInput: { file_path: 'C:\\repo\\.env.production' } }),
    true,
  ],
  [
    'edit nested .env.local',
    () => inspectToolCall({ toolName: 'Edit', toolInput: { file_path: '/repo/config/.env.local' } }),
    true,
  ],
  ['glob .env*', () => inspectToolCall({ toolName: 'Glob', toolInput: { pattern: '**/.env*' } }), true],
  ['grep .env regex', () => inspectToolCall({ toolName: 'Grep', toolInput: { pattern: '\\.env\\.local' } }), true],
  ['bash printenv', () => inspectToolCall({ toolName: 'Bash', toolInput: { command: 'printenv' } }), true],
  ['bash env', () => inspectToolCall({ toolName: 'Bash', toolInput: { command: 'env' } }), true],
  ['bash export -p', () => inspectToolCall({ toolName: 'Bash', toolInput: { command: 'export -p' } }), true],
  [
    'code process.env',
    () => inspectToolCall({ toolName: 'Bash', toolInput: { command: "node -e 'console.log(process.env)'" } }),
    true,
  ],
  [
    'code os.environ',
    () => inspectToolCall({ toolName: 'Bash', toolInput: { command: "python -c 'import os; print(os.environ)'" } }),
    true,
  ],
  [
    'PowerShell env drive',
    () => inspectToolCall({ toolName: 'PowerShell', toolInput: { command: 'Get-ChildItem Env:' } }),
    true,
  ],
  ['permission read .env', () => inspectPermission({ action: 'read', resources: ['.env.production'] }), true],
  ['permission shell printenv', () => inspectPermission({ action: 'shell', resources: ['printenv'] }), true],
  [
    'template .env.example',
    () => inspectToolCall({ toolName: 'Read', toolInput: { file_path: '/repo/.env.example' } }),
    false,
  ],
  [
    'template .env.template',
    () => inspectToolCall({ toolName: 'Read', toolInput: { file_path: '/repo/.env.template' } }),
    false,
  ],
  [
    'template .env.sample',
    () => inspectToolCall({ toolName: 'Read', toolInput: { file_path: '/repo/.env.sample' } }),
    false,
  ],
  ['glob template', () => inspectToolCall({ toolName: 'Glob', toolInput: { pattern: '**/.env.example' } }), false],
  ['normal command', () => inspectToolCall({ toolName: 'Bash', toolInput: { command: 'npm test' } }), false],
  ['normal source file', () => inspectToolCall({ toolName: 'Edit', toolInput: { file_path: 'src/app.ts' } }), false],
  ['permission template', () => inspectPermission({ action: 'read', resources: ['.env.example'] }), false],
];

let failures = 0;
for (const [label, run, shouldBlock] of cases) {
  const verdict = run();
  const blocked = Boolean(verdict);
  if (blocked === shouldBlock) {
    console.log(`PASS  ${label}${blocked ? ` -> ${verdict.reason}` : ''}`);
  } else {
    failures += 1;
    console.error(`FAIL  ${label}: expected ${shouldBlock ? 'block' : 'allow'}`);
  }
}

if (failures > 0) {
  console.error(`${failures} env-guard self-test case(s) failed.`);
  process.exit(1);
}
console.log(`env-guard self-test passed: ${cases.length} case(s).`);
