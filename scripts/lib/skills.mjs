import { access, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';

const HERE = path.dirname(fileURLToPath(import.meta.url));

export const ROOT = path.resolve(HERE, '../..');
export const SKILLS_DIR = path.join(ROOT, 'skills');
export const CATALOG_PATH = path.join(ROOT, 'catalog.json');
export const README_PATH = path.join(ROOT, 'README.md');
export const SCHEMA_PATH = path.join(ROOT, 'schemas', 'catalog.schema.json');
export const CATALOG_START = '<!-- CATALOG:START -->';
export const CATALOG_END = '<!-- CATALOG:END -->';

const NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const LICENSE_ID = /^[A-Za-z0-9.+-]+$/;
const UNLICENSED = new Set(['proprietary', 'unlicensed']);

const normalize = (text) => text.replace(/\r\n/g, '\n');
const toPosix = (value) => value.split(path.sep).join('/');

async function exists(target) {
  try {
    await access(target);
    return true;
  } catch {
    return false;
  }
}

async function findSkillFiles() {
  if (!(await exists(SKILLS_DIR))) return [];

  const found = [];
  async function walk(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (entry.name === 'SKILL.md') found.push(full);
    }
  }

  await walk(SKILLS_DIR);
  return found.sort();
}

function parseSkillFile(content, relativePath) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(content);
  if (!match) {
    throw new Error(`${relativePath}: missing a valid frontmatter block at the start of the file`);
  }

  let data;
  try {
    data = parseYaml(match[1]);
  } catch (error) {
    throw new Error(`${relativePath}: invalid YAML (${error.message})`);
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error(`${relativePath}: frontmatter must be a YAML object`);
  }

  return { data, body: content.slice(match[0].length).trim() };
}

export async function collectSkills() {
  const entries = [];
  const errors = [];
  const warnings = [];
  const names = new Map();

  for (const file of await findSkillFiles()) {
    const relativePath = toPosix(path.relative(ROOT, file));
    const content = normalize(await readFile(file, 'utf8'));
    let data;
    let body;

    try {
      ({ data, body } = parseSkillFile(content, relativePath));
    } catch (error) {
      errors.push(error.message);
      continue;
    }

    const parts = toPosix(path.relative(SKILLS_DIR, file)).split('/');
    let owner;
    let directoryName;

    if (parts.length === 3 && parts[0] === 'own') {
      owner = 'own';
      directoryName = parts[1];
    } else if (parts.length === 4 && parts[0] === 'third-party') {
      owner = `third-party/${parts[1]}`;
      directoryName = parts[2];
      if (!NAME.test(parts[1])) {
        errors.push(`${relativePath}: the author directory must be kebab-case`);
      }
    } else {
      errors.push(
        `${relativePath}: path must be skills/own/<skill>/SKILL.md or skills/third-party/<author>/<skill>/SKILL.md`,
      );
      continue;
    }

    const name = data.name;
    if (typeof name !== 'string' || !NAME.test(name)) {
      errors.push(`${relativePath}: "name" must be kebab-case`);
    } else if (name !== directoryName) {
      errors.push(`${relativePath}: "name" (${name}) does not match the directory (${directoryName})`);
    }

    if (typeof data.description !== 'string' || !data.description.trim()) {
      errors.push(`${relativePath}: "description" is required`);
    }
    if (data.owner !== owner) {
      errors.push(`${relativePath}: "owner" (${data.owner}) does not match the path (${owner})`);
    }
    if (owner !== 'own' && (typeof data.author !== 'string' || !data.author.trim())) {
      errors.push(`${relativePath}: "author" is required for third-party skills`);
    }

    const license = data.license;
    if (typeof license !== 'string' || !LICENSE_ID.test(license)) {
      errors.push(`${relativePath}: "license" must be an SPDX identifier or "proprietary"`);
    }

    const source = data.source ?? null;
    if (source !== null && (typeof source !== 'string' || !/^https?:\/\//.test(source))) {
      errors.push(`${relativePath}: "source" must be an http(s) URL`);
    }
    if (owner !== 'own' && source === null) {
      errors.push(`${relativePath}: "source" is required for third-party skills`);
    }

    const tags = data.tags ?? [];
    if (!Array.isArray(tags) || tags.some((tag) => typeof tag !== 'string' || !tag.trim())) {
      errors.push(`${relativePath}: "tags" must be a list of non-empty strings`);
    }
    if (!body) {
      errors.push(`${relativePath}: SKILL.md has no content after the frontmatter`);
    }

    const skillDirectory = path.dirname(file);
    if (owner !== 'own' && !(await exists(path.join(skillDirectory, 'ORIGIN.md')))) {
      errors.push(`${relativePath}: missing ORIGIN.md with author, URL, and usage permission`);
    }
    if (
      typeof license === 'string' &&
      !UNLICENSED.has(license.toLowerCase()) &&
      !(await exists(path.join(skillDirectory, 'LICENSE')))
    ) {
      warnings.push(`${relativePath}: declares license ${license} but no LICENSE file is present`);
    }

    if (typeof name === 'string') {
      if (names.has(name)) {
        errors.push(`${relativePath}: duplicate name (already used by ${names.get(name)})`);
      } else {
        names.set(name, relativePath);
      }
    }

    entries.push({
      name: typeof name === 'string' ? name : directoryName,
      description: typeof data.description === 'string' ? data.description.trim() : '',
      author: typeof data.author === 'string' ? data.author.trim() : null,
      owner,
      license: typeof license === 'string' ? license : 'proprietary',
      source,
      tags: Array.isArray(tags) ? tags.map((tag) => tag.trim()) : [],
      path: relativePath,
    });
  }

  entries.sort((left, right) => left.path.localeCompare(right.path));
  return { entries, errors, warnings };
}

export function renderCatalog(entries) {
  return `${JSON.stringify({ $schema: './schemas/catalog.schema.json', skills: entries }, null, 2)}\n`;
}

function cell(value) {
  return String(value ?? '')
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, ' ')
    .trim();
}

export function renderTable(entries) {
  const header = '| Skill | Author | Provenance | License | Description |';
  const separator = '| --- | --- | --- | --- | --- |';
  if (entries.length === 0) {
    return [header, separator, '| _No skills yet._ | | | | |'].join('\n');
  }

  const rows = entries.map(
    (entry) =>
      `| [${cell(entry.name)}](${entry.path}) | ${cell(entry.author ?? '—')} | ${cell(entry.owner)} | ${cell(entry.license)} | ${cell(entry.description)} |`,
  );
  return [header, separator, ...rows].join('\n');
}

export function withCatalogTable(readme, entries) {
  const content = normalize(readme);
  const start = content.indexOf(CATALOG_START);
  const end = content.indexOf(CATALOG_END);
  if (start === -1 || end === -1 || end < start) return null;

  return `${content.slice(0, start + CATALOG_START.length)}\n${renderTable(entries)}\n${content.slice(end)}`;
}

export function printIssues(warnings, errors) {
  for (const warning of warnings) console.warn(`WARNING: ${warning}`);
  for (const error of errors) console.error(`ERROR: ${error}`);
}
