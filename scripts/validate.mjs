import { readFile } from 'node:fs/promises';
import Ajv from 'ajv';
import {
  CATALOG_PATH,
  README_PATH,
  SCHEMA_PATH,
  collectSkills,
  printIssues,
  renderCatalog,
  withCatalogTable,
} from './lib/skills.mjs';

const { entries, errors, warnings } = await collectSkills();
const expectedCatalog = renderCatalog(entries);

const schema = JSON.parse(await readFile(SCHEMA_PATH, 'utf8'));
const ajv = new Ajv({ allErrors: true });
const validateCatalog = ajv.compile(schema);
if (!validateCatalog(JSON.parse(expectedCatalog))) {
  for (const issue of validateCatalog.errors ?? []) {
    errors.push(`Catalog schema ${issue.instancePath || '/'}: ${issue.message}`);
  }
}

const actualCatalog = await readFile(CATALOG_PATH, 'utf8').catch(() => null);
if (actualCatalog === null) {
  errors.push('catalog.json is missing; run pnpm catalog:build');
} else if (actualCatalog.replace(/\r\n/g, '\n') !== expectedCatalog) {
  errors.push('catalog.json is out of date; run pnpm catalog:build');
}

const readme = await readFile(README_PATH, 'utf8').catch(() => null);
if (readme !== null) {
  const updated = withCatalogTable(readme, entries);
  if (updated !== null && updated !== readme.replace(/\r\n/g, '\n')) {
    errors.push('The catalog table in README.md is out of date; run pnpm catalog:build');
  }
}

printIssues(warnings, errors);
if (errors.length > 0) {
  console.error(`Validation failed: ${errors.length} error(s).`);
  process.exit(1);
}

console.log(`Validation passed: ${entries.length} skill(s).`);
