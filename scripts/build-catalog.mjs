import { readFile, writeFile } from 'node:fs/promises';
import {
  CATALOG_PATH,
  README_PATH,
  collectSkills,
  printIssues,
  renderCatalog,
  withCatalogTable,
} from './lib/skills.mjs';

const { entries, errors, warnings } = await collectSkills();
printIssues(warnings, errors);

if (errors.length > 0) {
  console.error(`Catalog not generated: ${errors.length} error(s).`);
  process.exit(1);
}

await writeFile(CATALOG_PATH, renderCatalog(entries), 'utf8');
console.log(`catalog.json updated (${entries.length} skill(s)).`);

const readme = await readFile(README_PATH, 'utf8').catch(() => null);
if (readme === null) {
  console.log('README.md not found; skipping the catalog table.');
} else {
  const updated = withCatalogTable(readme, entries);
  if (updated === null) {
    console.log('README.md has no catalog markers; skipping the table.');
  } else if (updated !== readme.replace(/\r\n/g, '\n')) {
    await writeFile(README_PATH, updated, 'utf8');
    console.log('Catalog table updated in README.md.');
  }
}
