/**
 * Quick static checks for key files (run: node scripts/quick-check.js)
 * Not a replacement for running the Electron app.
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const mustExist = [
  'package.json',
  'src/main/main.js',
  'src/main/db/database.js',
  'src/main/ipc/dbHandlers.js',
  'src/preload/preload.js',
  'src/renderer/index.html',
  'src/renderer/app/app.js',
  'src/renderer/app/audioManager.js',
  'docs/WORD_TEMPLATE.md',
];

let ok = true;
for (const rel of mustExist) {
  const p = path.join(root, rel);
  if (!fs.existsSync(p)) {
    console.error('[MISSING]', rel);
    ok = false;
  } else {
    console.log('[OK]', rel);
  }
}

// Basic sanity: package has main
try {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  if (pkg.main !== 'src/main/main.js') {
    console.error('[WARN] package.json main is not src/main/main.js');
    ok = false;
  } else {
    console.log('[OK] package.json main');
  }
} catch (e) {
  console.error('[ERR] package.json parse', e.message);
  ok = false;
}

if (!ok) {
  console.error('\nQuick check FAILED');
  process.exit(1);
}
console.log('\nQuick check PASSED (static). Run "npm start" on Windows to validate runtime.');
