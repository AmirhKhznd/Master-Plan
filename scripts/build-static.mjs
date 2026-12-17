import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist');
fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

fs.copyFileSync('index.html', path.join(distDir, 'index.html'));
if (fs.existsSync('css')) {
  fs.cpSync('css', path.join(distDir, 'css'), { recursive: true });
}
if (fs.existsSync('js')) {
  fs.cpSync('js', path.join(distDir, 'js'), { recursive: true });
}
if (fs.existsSync('public')) {
  fs.cpSync('public', distDir, { recursive: true });
}
for (const doc of [
  'README.md',
  'CHANGELOG.md',
  'TECHNICAL_AUDIT.md',
  'EXCEL_MAPPING.md',
  'CALCULATION_RULES.md',
  'DATA_MODEL.md',
  'TEST_REPORT.md',
]) {
  if (fs.existsSync(doc)) {
    fs.copyFileSync(doc, path.join(distDir, doc));
  }
}
console.log('Static pure HTML/CSS/JS bundle prepared in dist/.');
