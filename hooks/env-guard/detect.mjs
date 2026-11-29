const SAFE_TEMPLATES = new Set(['.env.example', '.env.template', '.env.sample']);

const COMMAND_RULES = [
  ['printenv', /(^|[^A-Za-z0-9_.-])printenv\b/i],
  ['env command', /(^|[^A-Za-z0-9_.-])env(?=\s|$|["'`;|&])/i],
  ['export -p', /\bexport\s+-[A-Za-z]*p[A-Za-z]*\b/i],
  ['declare -p', /\bdeclare\s+-[A-Za-z]*p[A-Za-z]*\b/i],
  ['process.env', /\bprocess\s*\.\s*env\b/i],
  ['os.environ', /\bos\s*\.\s*environ\b/i],
  ['PowerShell env drive', /\$env:\w*|\b(?:get-childitem|gci|dir|ls)\s+env:/i],
  ['/proc environ', /\/proc\/(?:self|\d+)\/environ\b/i],
];

const PATH_KEYS = [
  'file_path',
  'path',
  'notebook_path',
  'new_path',
  'old_path',
  'file_paths',
  'files',
  'target',
  'uri',
];
const PATTERN_KEYS = ['pattern', 'glob', 'query', 'regex', 'search'];
const COMMAND_KEYS = ['command'];

function block(reason) {
  return {
    reason: `BLOCKED by env-guard: ${reason}. Templates (.env.example, .env.template, .env.sample) are allowed.`,
  };
}

function segments(value) {
  const text = String(value ?? '');
  const result = [];
  let current = '';
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char === '/') {
      result.push(current);
      current = '';
      continue;
    }
    if (char === '\\') {
      const next = text[index + 1];
      if (next === '.') {
        if (current.length > 0) result.push(current);
        current = '.';
        index += 1;
        continue;
      }
      if (next === '\\') {
        result.push(current);
        current = '';
        index += 1;
        continue;
      }
      result.push(current);
      current = '';
      continue;
    }
    current += char;
  }
  result.push(current);
  return result;
}

function envFileToken(segment) {
  const token = segment.trim().replace(/[?*]+$/, '');
  if (!token.startsWith('.env')) return null;
  if (!/^\.env(?:\..*)?$/.test(token)) return null;
  if (SAFE_TEMPLATES.has(token.toLowerCase())) return null;
  return token;
}

function findEnvFile(values) {
  for (const value of values) {
    if (typeof value !== 'string') continue;
    for (const segment of segments(value)) {
      const token = envFileToken(segment);
      if (token) return token;
    }
  }
  return null;
}

function findEnvCommand(text) {
  if (typeof text !== 'string') return null;
  for (const [name, pattern] of COMMAND_RULES) {
    if (pattern.test(text)) return name;
  }
  return null;
}

function valuesFor(input, keys) {
  const values = [];
  for (const key of keys) {
    const value = input?.[key];
    if (typeof value === 'string') values.push(value);
    else if (Array.isArray(value)) values.push(...value.filter((item) => typeof item === 'string'));
  }
  return values;
}

export function inspectPermission({ action = '', resources = [] } = {}) {
  const values = Array.isArray(resources) ? resources : [resources];
  const envFile = findEnvFile(values);
  if (envFile) return block(`attempt to access environment file '${envFile}'`);

  if (['shell', 'grep', 'read', 'edit', 'glob'].includes(action)) {
    for (const value of values) {
      const command = findEnvCommand(value);
      if (command) return block(`attempt to expose environment variables (${command})`);
    }
  }
  return null;
}

export function inspectToolCall({ toolName = '', toolInput = {} } = {}) {
  const input = toolInput && typeof toolInput === 'object' ? toolInput : {};
  const fileValues = valuesFor(input, PATH_KEYS);
  const patternValues = valuesFor(input, PATTERN_KEYS);
  const commandValues = valuesFor(input, COMMAND_KEYS);

  const envFile = findEnvFile([...fileValues, ...patternValues, ...commandValues]);
  if (envFile) return block(`attempt to access environment file '${envFile}'`);

  for (const text of [...commandValues, ...patternValues]) {
    const command = findEnvCommand(text);
    if (command) return block(`attempt to expose environment variables (${command})`);
  }
  return null;
}
