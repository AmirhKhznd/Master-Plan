import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

function collectJsFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectJsFiles(full));
    } else if (entry.name.endsWith('.js') || entry.name.endsWith('.mjs')) {
      results.push(full);
    }
  }
  return results;
}

const files = [
  ...collectJsFiles('js'),
  ...collectJsFiles('scripts'),
  ...(fs.existsSync('server.mjs') ? ['server.mjs'] : []),
];

for (const file of files) {
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}
console.log(`Syntax check passed for ${files.length} pure JavaScript files.`);
